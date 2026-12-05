import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  formatDate,
  formatPeso,
  formatTime,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
} from "@/lib/format";
import { manilaStartOfDay, salesReport } from "@/lib/reports";
import { queryOrders } from "@/lib/order-queries";
import { createClient } from "@/lib/supabase/server";
import { PLACEHOLDER_OPTION } from "@/lib/menu-review";
import { PanelHeader } from "@/components/dashboard-shell";
import { OrderStatusBadge } from "@/components/status-badges";
import type { Order } from "@/lib/types";

export const metadata: Metadata = {
  title: "Owner overview",
  robots: { index: false },
};

const itemsLine = (o: Order) =>
  (o.items ?? [])
    .map(
      (i) =>
        `${i.quantity}× ${i.product_name_snapshot}${i.variant_name_snapshot ? ` (${i.variant_name_snapshot})` : ""}`,
    )
    .join(", ");

type MenuRow = {
  description: string | null;
  price_approved: boolean;
  variants: { variant_name: string; is_active: boolean }[];
};

/**
 * What needs the owner's attention, most urgent first: orders waiting to be accepted, then
 * setup the website still needs from the owner, then today's figures and the latest orders.
 */
export default async function OwnerDashboard() {
  await requireRole(["owner"]);
  const start = manilaStartOfDay();
  const tomorrow = new Date(start.getTime() + 86400_000);
  const supabase = await createClient();
  const [today, pending, recent, menu, inquiries, staff] = await Promise.all([
    salesReport(start, tomorrow),
    supabase
      .from("sb_orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    queryOrders({ page: 1 }, { pageSize: 6 }),
    supabase
      .from("sb_products")
      .select(
        "description,price_approved,variants:sb_product_variants(variant_name,is_active)",
      )
      .is("archived_at", null),
    supabase
      .from("sb_customer_inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase
      .from("sb_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "staff")
      .eq("is_active", true),
  ]);
  const t = today.report;
  const waiting = pending.count ?? 0;
  const items = (menu.data ?? []) as MenuRow[];
  const unapproved = items.filter((i) => !i.price_approved).length;
  const placeholders = items.filter(
    (i) =>
      !i.price_approved &&
      i.variants.some(
        (v) => v.is_active && PLACEHOLDER_OPTION.test(v.variant_name),
      ),
  ).length;
  const noDescription = items.filter((i) => !i.description?.trim()).length;

  const todo = [
    unapproved > 0 && {
      href: "/owner/menu/review",
      title: `${unapproved} menu item${unapproved === 1 ? "" : "s"} can't be ordered yet`,
      text: "Approve their prices so customers can order them.",
    },
    placeholders > 0 && {
      href: "/owner/menu/review",
      title: `${placeholders} item${placeholders === 1 ? " has" : "s have"} placeholder options`,
      text: "Rename “Option 1” and “Option 2”, or switch them off.",
    },
    noDescription > 0 && {
      href: "/owner/menu/review",
      title: `${noDescription} item${noDescription === 1 ? "" : "s"} without a description`,
      text: "Optional.",
    },
    (staff.count ?? 0) === 0 && {
      href: "/owner/staff",
      title: "No staff accounts yet",
      text: "Add the people who accept and prepare orders.",
    },
    (inquiries.count ?? 0) > 0 && {
      href: "/owner/customers#messages",
      title: `${inquiries.count} new message${inquiries.count === 1 ? "" : "s"}`,
      text: "From the contact form.",
    },
  ].filter(Boolean) as { href: string; title: string; text: string }[];

  const statuses = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "completed",
    "cancelled",
  ] as const;
  const figures = [
    { label: "Sales (paid)", value: formatPeso(t?.paid_revenue ?? 0) },
    { label: "Orders", value: String(t?.total_orders ?? 0) },
    {
      label: "Unpaid",
      value: formatPeso(t?.unpaid_total ?? 0),
      hint: `${t?.unpaid_orders ?? 0} order${t?.unpaid_orders === 1 ? "" : "s"}`,
    },
  ];

  return (
    <>
      <PanelHeader title="Overview">
        <span className="text-[0.9375rem] text-warmgray">
          {formatDate(new Date().toISOString())}
        </span>
      </PanelHeader>
      {(today.error || pending.error) && (
        <p role="alert" className="mb-6 text-danger">
          Some figures couldn&apos;t load:{" "}
          {today.error ?? pending.error?.message}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section
          aria-labelledby="waiting-heading"
          className={`flex flex-col justify-between gap-5 rounded-sm p-6 ${waiting > 0 ? "bg-espresso text-ivory" : "panel"}`}
        >
          <div>
            <h2
              id="waiting-heading"
              className={`text-[0.9375rem] font-medium ${waiting > 0 ? "text-ivory" : ""}`}
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Waiting to be accepted
            </h2>
            <p className="tabular mt-1 text-[3.5rem] leading-none font-semibold">
              {waiting}
            </p>
            <p
              className={`mt-2 text-[0.9375rem] ${waiting > 0 ? "text-ivory/80" : "text-warmgray"}`}
            >
              {waiting > 0
                ? "Customers are waiting. Accept or decline on the order board."
                : "Nothing is waiting. New orders ring on the order board."}
            </p>
          </div>
          <Link
            href="/staff/orders"
            className={`btn self-start ${waiting > 0 ? "bg-ivory text-espresso hover:bg-cream" : "btn-secondary"}`}
          >
            Open the order board
          </Link>
        </section>

        <section aria-labelledby="today-heading" className="panel p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="today-heading"
              className="text-[0.9375rem] font-medium"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Today
            </h2>
            <Link href="/owner/reports" className="link text-[0.875rem]">
              Sales reports
            </Link>
          </div>
          <dl className="mt-3 grid grid-cols-3 divide-x divide-beige">
            {figures.map((f, i) => (
              <div key={f.label} className={i === 0 ? "pr-4" : "px-4"}>
                <dt className="text-[0.8125rem] text-warmgray">{f.label}</dt>
                <dd className="tabular mt-1 text-[1.25rem] font-semibold sm:text-[1.5rem]">
                  {f.value}
                </dd>
                {f.hint && (
                  <dd className="text-[0.8125rem] text-warmgray">{f.hint}</dd>
                )}
              </div>
            ))}
          </dl>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t hairline pt-4 text-[0.8125rem] text-warmgray">
            {statuses.map((s) => (
              <li key={s}>
                {ORDER_STATUS_LABEL[s]}{" "}
                <span className="tabular font-semibold text-espresso">
                  {t?.by_status?.[s] ?? 0}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="latest-heading" className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 id="latest-heading" className="text-[1.5rem]">
            Latest orders
          </h2>
          <Link href="/owner/orders" className="link text-[0.9375rem]">
            All orders
          </Link>
        </div>
        {recent.orders.length === 0 ? (
          <p className="mt-4 rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">
            No orders yet.
          </p>
        ) : (
          <ul className="panel mt-4 divide-y divide-beige">
            {recent.orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/owner/orders/${o.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-200 hover:bg-cream/50 md:grid-cols-[10rem_minmax(0,1fr)_7rem_6rem]"
                >
                  <span className="min-w-0">
                    <span className="tabular block font-semibold">
                      {o.order_number}
                    </span>
                    <span className="block text-[0.8125rem] text-warmgray">
                      {formatTime(o.created_at)} ·{" "}
                      {ORDER_TYPE_LABEL[o.order_type]}
                      {o.table_number ? `, table ${o.table_number}` : ""}
                      <span className="tabular md:hidden">
                        {" "}
                        · {formatPeso(o.total)}
                      </span>
                    </span>
                  </span>
                  <span className="order-3 col-span-2 min-w-0 truncate text-[0.9375rem] md:order-none md:col-span-1">
                    <span className="font-medium">{o.customer_name}</span>
                    <span className="text-warmgray"> · {itemsLine(o)}</span>
                  </span>
                  <span className="justify-self-end md:justify-self-start">
                    <OrderStatusBadge status={o.status} />
                  </span>
                  <span className="tabular order-4 hidden text-right font-medium md:order-none md:block">
                    {formatPeso(o.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {todo.length > 0 && (
        <section aria-labelledby="todo-heading" className="mt-10">
          <h2 id="todo-heading" className="text-[1.5rem]">
            To do
          </h2>
          <ul className="panel mt-4 divide-y divide-beige">
            {todo.map((x) => (
              <li key={x.title}>
                <Link
                  href={x.href}
                  className="flex items-center justify-between gap-4 px-4 py-3 transition-colors duration-200 hover:bg-cream/50"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{x.title}</span>
                    <span className="block text-[0.875rem] text-warmgray">
                      {x.text}
                    </span>
                  </span>
                  <span aria-hidden className="shrink-0 text-caramel">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
