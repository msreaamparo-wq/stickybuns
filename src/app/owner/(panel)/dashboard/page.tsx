import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  formatDate,
  formatPeso,
  formatTime,
  ORDER_TYPE_LABEL,
} from "@/lib/format";
import { fillSeries, manilaStartOfDay, salesAnalytics, salesReport } from "@/lib/reports";
import { averageOrder, busiest, hourSeries, percentDelta } from "@/lib/analytics";
import { C, CompareBars, Legend, TrendStat } from "@/components/owner/analytics-charts";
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
  const DAY = 86400_000;
  const weekFrom = new Date(start.getTime() - 6 * DAY);
  const [today, pending, recent, menu, inquiries, staff, todayA, week, weekA] = await Promise.all([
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
    salesAnalytics(start, tomorrow, new Date(start.getTime() - 7 * DAY), new Date(tomorrow.getTime() - 7 * DAY)),
    salesReport(weekFrom, tomorrow, "day"),
    salesAnalytics(weekFrom, tomorrow),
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

  const lastWeekday = new Date(start.getTime() - 7 * DAY).toLocaleDateString("en-PH", { weekday: "long", timeZone: "Asia/Manila" });
  const vs = `vs last ${lastWeekday}`;
  const cur = todayA.analytics?.current;
  const prev = todayA.analytics?.previous;
  const avg = cur ? averageOrder(cur) : null;
  const prevAvg = prev ? averageOrder(prev) : null;
  const weekSeries = week.report ? fillSeries(week.report.series, weekFrom, tomorrow, "day") : [];
  const prevSeries = weekA.analytics ? fillSeries(weekA.analytics.previous_series.map((x) => ({ ...x, orders: 0 })), new Date(weekFrom.getTime() - 7 * DAY), weekFrom, "day") : [];
  const chart = weekSeries.map((x, i) => ({
    label: new Date(`${x.bucket.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-PH", { weekday: "short", timeZone: "UTC" }),
    current: x.revenue,
    previous: prevSeries[i]?.revenue ?? 0,
  }));
  const weekTotal = weekA.analytics?.current.paid_revenue ?? 0;
  const weekDelta = weekA.analytics ? percentDelta(weekTotal, weekA.analytics.previous.paid_revenue) : null;
  const top = (t?.best_sellers ?? []).slice(0, 3);
  const busyHour = todayA.analytics ? busiest(hourSeries(todayA.analytics.by_hour)) : null;
  const hourText = (h: number) => {
    const f = (x: number) => `${x % 12 === 0 ? 12 : x % 12}`;
    return `${f(h)}–${f(h + 1)} ${h + 1 < 12 || h + 1 === 24 ? "AM" : "PM"}`;
  };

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

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <TrendStat label="Sales today (paid)" value={formatPeso(t?.paid_revenue ?? 0)} delta={cur && prev ? percentDelta(cur.paid_revenue, prev.paid_revenue) : undefined} against={vs} />
        <TrendStat label="Orders today" value={t?.total_orders ?? 0} delta={cur && prev ? percentDelta(cur.total_orders, prev.total_orders) : undefined} against={vs}
          hint={t?.unpaid_orders ? `${formatPeso(t.unpaid_total)} unpaid in ${t.unpaid_orders} order${t.unpaid_orders === 1 ? "" : "s"}` : undefined} />
        <TrendStat label="Average order" value={avg === null ? "–" : formatPeso(avg)} delta={avg !== null && prevAvg !== null ? percentDelta(avg, prevAvg) : cur ? null : undefined} against={vs} />
        <div className={`flex h-full flex-col rounded-sm border p-5 ${waiting > 0 ? "border-caramel bg-caramel text-ivory" : "panel"}`}>
          <dt className={`text-[0.8125rem] ${waiting > 0 ? "text-cream" : "text-warmgray"}`}>Waiting to be accepted</dt>
          <dd className="tabular mt-1 text-[1.75rem] leading-tight font-semibold">{waiting}</dd>
          <dd className="mt-auto pt-2">
            <Link href="/owner/board" className={`text-[0.875rem] font-medium underline underline-offset-4 ${waiting > 0 ? "text-ivory" : "text-caramel"}`}>
              Open the order board
            </Link>
          </dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section aria-labelledby="week-heading" className="panel p-5 lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="week-heading" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>Sales, last 7 days</h2>
            <Legend items={[{ label: "This week", colour: C.caramel }, { label: "Week before", colour: C.cream }]} />
          </div>
          {week.error || weekA.error ? (
            <p role="alert" className="mt-3 text-danger">The chart couldn&apos;t load: {week.error ?? weekA.error}</p>
          ) : chart.every((d) => !d.current && !d.previous) ? (
            <p className="mt-3 py-10 text-center text-[0.9375rem] text-warmgray">No paid sales in the last two weeks yet. Orders count here once they are marked paid.</p>
          ) : (
            <div className="mt-4"><CompareBars label="Paid sales per day, this week and the week before" data={chart} /></div>
          )}
          <p className="mt-2 text-[0.875rem] text-warmgray">
            This week {formatPeso(weekTotal)}
            {weekDelta && (
              <span className="font-semibold" style={{ color: weekDelta.direction === "flat" ? C.warmgray : weekDelta.good ? C.up : C.down }}>
                {" · "}{weekDelta.direction === "up" ? "▲" : weekDelta.direction === "down" ? "▼" : ""} {weekDelta.text}
              </span>
            )}{" "}
            vs the week before. <Link href="/owner/reports" className="link">Sales reports</Link>
          </p>
        </section>
        <section aria-labelledby="top-heading" className="panel flex flex-col p-5 lg:col-span-4">
          <h2 id="top-heading" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>Top sellers today</h2>
          {top.length === 0 ? (
            <p className="mt-3 text-[0.9375rem] text-warmgray">Nothing paid yet today.</p>
          ) : (
            <ol className="mt-2 divide-y divide-beige">
              {top.map((x, i) => (
                <li key={x.name} className="flex items-center gap-3 py-2.5 text-[0.9375rem]">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cream text-[0.8125rem] font-semibold text-caramel">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{x.name}</span>
                  <span className="tabular text-[0.875rem] text-warmgray">{x.quantity} sold</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-auto border-t hairline pt-4">
            <h3 className="text-[0.9375rem] font-semibold">Busiest hour today</h3>
            {busyHour ? (
              <>
                <p className="tabular mt-1 text-[1.375rem] font-semibold">{hourText(busyHour.hour)}</p>
                <p className="text-[0.8125rem] text-warmgray">{busyHour.value} order{busyHour.value === 1 ? "" : "s"}</p>
              </>
            ) : (
              <p className="mt-1 text-[0.9375rem] text-warmgray">No orders yet today.</p>
            )}
          </div>
        </section>
      </div>

      <section aria-labelledby="latest-heading" className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 id="latest-heading" className="text-[1.5rem]">
            Latest orders
          </h2>
          <Link href="/owner/orders" className="link inline-flex min-h-11 items-center text-[0.9375rem]">
            All orders
          </Link>
        </div>
        {recent.orders.length === 0 ? (
          <EmptyState className="mt-4" title="No orders yet" action={{ href: "/owner/orders/new", label: "New order", primary: true }}>
            Orders from the website and the counter appear here.
          </EmptyState>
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
