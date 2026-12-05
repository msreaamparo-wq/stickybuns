import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPeso, ORDER_STATUS_LABEL } from "@/lib/format";
import { manilaStartOfDay, salesReport } from "@/lib/reports";
import { queryOrders } from "@/lib/order-queries";
import { createClient } from "@/lib/supabase/server";
import { PLACEHOLDER_OPTION } from "@/lib/menu-review";
import { PanelHeader } from "@/components/dashboard-shell";
import { OrdersTable } from "@/components/orders-table";
import { Stat } from "@/components/owner/stat";

export const metadata: Metadata = { title: "Owner overview", robots: { index: false } };

type MenuRow = { description: string | null; price_approved: boolean; variants: { variant_name: string; is_active: boolean }[] };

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
    supabase.from("sb_orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    queryOrders({ page: 1 }, { pageSize: 6 }),
    supabase.from("sb_products").select("description,price_approved,variants:sb_product_variants(variant_name,is_active)").is("archived_at", null),
    supabase.from("sb_customer_inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("sb_profiles").select("id", { count: "exact", head: true }).eq("role", "staff").eq("is_active", true),
  ]);
  const t = today.report;
  const waiting = pending.count ?? 0;
  const items = (menu.data ?? []) as MenuRow[];
  const unapproved = items.filter((i) => !i.price_approved).length;
  const placeholders = items.filter((i) => !i.price_approved && i.variants.some((v) => v.is_active && PLACEHOLDER_OPTION.test(v.variant_name))).length;
  const noDescription = items.filter((i) => !i.description?.trim()).length;

  const todo = [
    unapproved > 0 && {
      href: "/owner/menu/review",
      title: `${unapproved} menu item${unapproved === 1 ? "" : "s"} can't be ordered yet`,
      text: "Check the prices and approve them. Customers can only order approved items online.",
    },
    placeholders > 0 && {
      href: "/owner/menu/review",
      title: `${placeholders} item${placeholders === 1 ? " has" : "s have"} placeholder options`,
      text: "Rename “Option 1”, “Option 2” to what customers choose, or switch off the ones you don't offer.",
    },
    noDescription > 0 && {
      href: "/owner/menu/review",
      title: `${noDescription} item${noDescription === 1 ? "" : "s"} without a description`,
      text: "Optional. Add a short description only where you can confirm the details.",
    },
    (staff.count ?? 0) === 0 && {
      href: "/owner/staff",
      title: "No staff accounts yet",
      text: "Add the people who will accept and prepare orders, so they can use the order board.",
    },
    (inquiries.count ?? 0) > 0 && {
      href: "/owner/customers#messages",
      title: `${inquiries.count} new message${inquiries.count === 1 ? "" : "s"}`,
      text: "From the contact form.",
    },
  ].filter(Boolean) as { href: string; title: string; text: string }[];

  const statuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"] as const;

  return (
    <>
      <PanelHeader title="Overview" />
      {(today.error || pending.error) && (
        <p role="alert" className="mb-6 text-danger">Some figures couldn&apos;t load: {today.error ?? pending.error?.message}</p>
      )}

      <section aria-labelledby="waiting-heading"
        className={`panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between ${waiting > 0 ? "border-2 border-caramel" : ""}`}>
        <div>
          <h2 id="waiting-heading" className="text-[1.25rem] leading-tight">Orders waiting to be accepted</h2>
          <p className="tabular mt-1 text-5xl font-semibold">{waiting}</p>
          <p className="mt-1 text-[0.9375rem] text-warmgray">
            {waiting > 0 ? "Accept or decline them on the live order board." : "Nothing is waiting. New orders appear on the order board with a sound."}
          </p>
        </div>
        <Link href="/staff/orders" className={`btn ${waiting > 0 ? "btn-primary" : "btn-secondary"} shrink-0`}>Open the order board</Link>
      </section>

      {todo.length > 0 && (
        <section aria-labelledby="todo-heading" className="mt-8">
          <h2 id="todo-heading" className="text-[1.5rem]">Needs your input</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {todo.map((x) => (
              <li key={x.title}>
                <Link href={x.href} className="panel block h-full p-4 transition-colors duration-200 hover:bg-cream/50">
                  <p className="font-semibold">{x.title}</p>
                  <p className="mt-1 text-[0.9375rem] text-warmgray">{x.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="today-heading" className="mt-10">
        <h2 id="today-heading" className="text-[1.5rem]">Today</h2>
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Sales today (paid)" value={formatPeso(t?.paid_revenue ?? 0)} />
          <Stat label="Orders today" value={t?.total_orders ?? 0} />
          <Stat label="Unpaid today" value={formatPeso(t?.unpaid_total ?? 0)} hint={`${t?.unpaid_orders ?? 0} order${t?.unpaid_orders === 1 ? "" : "s"}`} />
        </dl>
        <p className="mt-3 text-[0.9375rem] text-warmgray">
          {statuses.map((s, i) => (
            <span key={s}>
              {i > 0 && ", "}
              {ORDER_STATUS_LABEL[s]} <span className="tabular font-medium text-espresso">{t?.by_status?.[s] ?? 0}</span>
            </span>
          ))}
          . <Link href="/owner/reports" className="link">Reports</Link>
        </p>
      </section>

      <section aria-labelledby="latest-heading" className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 id="latest-heading" className="text-[1.5rem]">Latest orders</h2>
          <Link href="/owner/orders" className="btn btn-quiet">All orders</Link>
        </div>
        <div className="mt-4">
          <OrdersTable orders={recent.orders} detailHref={(o) => `/owner/orders/${o.id}`} empty="No orders yet." />
        </div>
      </section>
    </>
  );
}
