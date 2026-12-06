import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPeso } from "@/lib/format";
import { fillSeries, presetRange, salesAnalytics, salesReport, type Preset } from "@/lib/reports";
import { averageOrder, busiest, cancelRate, hourSeries, percentDelta, shares, weekdaySeries } from "@/lib/analytics";
import { ORDER_TYPE_LABEL } from "@/lib/format";
import { PanelHeader } from "@/components/dashboard-shell";
import { BusyColumns, C, CompareBars, Legend, SplitBar, TrendStat } from "@/components/owner/analytics-charts";

export const metadata: Metadata = { title: "Sales reports", robots: { index: false } };

const PRESETS: { key: Preset; label: string }[] = [
  { key: "today", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
  { key: "year", label: "Annual" },
];

function bucketLabel(iso: string, bucket: string) {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (bucket === "month") return d.toLocaleDateString("en-PH", { month: "short", year: "2-digit", timeZone: "UTC" });
  if (bucket === "year") return String(d.getUTCFullYear());
  return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default async function Reports({ searchParams }: PageProps<"/owner/reports">) {
  await requireRole(["owner"]);
  const sp = await searchParams;
  const preset = (["today", "week", "month", "year", "custom"].includes(String(sp.range)) ? sp.range : "week") as Preset;
  const range = presetRange(preset, typeof sp.from === "string" ? sp.from : undefined, typeof sp.to === "string" ? sp.to : undefined);
  const [{ report: r, error }, { analytics: a, error: aError }] = await Promise.all([
    salesReport(range.from, range.to, range.bucket),
    salesAnalytics(range.from, range.to),
  ]);
  const qs = new URLSearchParams({ range: preset, ...(preset === "custom" ? { from: String(sp.from), to: String(sp.to) } : {}) }).toString();
  const toDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(d);

  return (
    <>
      <PanelHeader title="Sales reports">
        <a href={`/owner/reports/export?format=csv&${qs}`} className="btn btn-secondary btn-sm">Export CSV</a>
        <a href={`/owner/reports/export?format=pdf&${qs}`} className="btn btn-secondary btn-sm">Export PDF</a>
      </PanelHeader>

      <div className="panel mb-8 flex flex-wrap items-end gap-4 p-4">
        <nav aria-label="Report period" className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <Link key={p.key} href={`/owner/reports?range=${p.key}`} aria-current={preset === p.key ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-xs px-3 text-[0.9375rem] transition-colors duration-200 ${preset === p.key ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>
              {p.label}
            </Link>
          ))}
        </nav>
        <form action="/owner/reports" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <div>
            <label htmlFor="r-from" className="field-label text-[0.875rem]">From</label>
            <input id="r-from" name="from" type="date" required defaultValue={toDay(range.from)} className="input min-h-11 py-2" />
          </div>
          <div>
            <label htmlFor="r-to" className="field-label text-[0.875rem]">To</label>
            <input id="r-to" name="to" type="date" required defaultValue={toDay(new Date(range.to.getTime() - 1))} className="input min-h-11 py-2" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Show</button>
        </form>
      </div>

      <h2 className="text-[1.5rem]">
        {range.label}{" "}
        <span className="text-[0.9375rem] text-warmgray" style={{ fontFamily: "var(--font-sans)" }}>compared with the {range.label === "Today" ? "day" : "period"} before</span>
      </h2>
      {error || !r ? (
        <p role="alert" className="mt-4 text-danger">The report couldn&apos;t load: {error}</p>
      ) : (
        <>
          <Analytics report={r} analytics={a} error={aError} bucket={range.bucket} from={range.from} to={range.to} />
          <div className="mt-8 grid gap-8 xl:grid-cols-2">
            <section className="panel p-5">
              <h3 className="font-semibold">Best-selling items</h3>
              <RankTable heading="Item" rows={r.best_sellers.map((b) => ({ name: b.name, qty: b.quantity, rev: b.revenue }))} />
            </section>
            <section className="panel p-5">
              <h3 className="font-semibold">Sales by category</h3>
              <RankTable heading="Category" rows={r.by_category.map((b) => ({ name: b.category, qty: b.quantity, rev: b.revenue }))} />
            </section>
          </div>
          <p className="mt-6 text-[0.8125rem] text-warmgray">Revenue counts paid orders only. Unpaid, refunded and cancelled orders are shown separately.</p>
        </>
      )}
    </>
  );
}

function RankTable({ rows, heading }: { rows: { name: string; qty: number; rev: number }[]; heading: string }) {
  if (!rows.length) return <p className="mt-3 text-warmgray">No paid sales yet.</p>;
  const max = Math.max(...rows.map((r) => r.rev), 1);
  return (
    <table className="mt-3 w-full text-[0.9375rem]">
      <thead className="text-left text-[0.8125rem] text-warmgray">
        <tr><th scope="col" className="py-1.5 font-medium">{heading}</th><th scope="col" className="py-1.5 text-right font-medium">Qty</th><th scope="col" className="py-1.5 text-right font-medium">Revenue</th></tr>
      </thead>
      <tbody className="divide-y divide-beige">
        {rows.map((r) => (
          <tr key={r.name}>
            <td className="py-2">
              {r.name}
              <span className="mt-1 block h-1 rounded-full bg-caramel-soft/60" style={{ width: `${(r.rev / max) * 100}%` }} aria-hidden="true" />
            </td>
            <td className="tabular py-2 text-right">{r.qty}</td>
            <td className="tabular py-2 text-right">{formatPeso(r.rev)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const days = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 86400_000);

function Analytics({ report: r, analytics: a, error, bucket, from, to }: {
  report: NonNullable<Awaited<ReturnType<typeof salesReport>>["report"]>;
  analytics: Awaited<ReturnType<typeof salesAnalytics>>["analytics"];
  error: string | null; bucket: "day" | "week" | "month" | "year"; from: Date; to: Date;
}) {
  const series = fillSeries(r.series, from, to, bucket);
  const cur = a?.current ?? { paid_revenue: r.paid_revenue, paid_orders: r.paid_orders, total_orders: r.total_orders, cancelled_orders: r.cancelled_orders };
  const prev = a?.previous;
  const avg = averageOrder(cur);
  const prevAvg = prev ? averageOrder(prev) : null;
  const against = "vs the period before";
  const prevByIndex = bucket === "day" && a ? fillSeries(a.previous_series.map((s) => ({ ...s, orders: 0 })), new Date(from.getTime() - (to.getTime() - from.getTime())), from, "day") : null;
  const chart = series.map((s, i) => ({ label: bucketLabel(s.bucket, bucket), current: s.revenue, ...(prevByIndex ? { previous: prevByIndex[i]?.revenue ?? 0 } : {}) }));
  const hours = a ? hourSeries(a.by_hour) : [];
  const week = a ? weekdaySeries(a.by_weekday) : [];
  const busyHour = busiest(hours.map((h) => ({ ...h })));
  const busyDay = busiest(week);
  const typeColours: Record<string, string> = { pickup: C.espresso, dine_in: C.caramel, delivery: C.latte };
  const typeParts = a ? shares(["pickup", "dine_in", "delivery"].map((k) => ({ key: k, value: a.by_type[k]?.orders ?? 0 }))).map((p) => ({ name: ORDER_TYPE_LABEL[p.key as keyof typeof ORDER_TYPE_LABEL] ?? p.key, pct: p.pct, detail: `${p.value} order${p.value === 1 ? "" : "s"}`, colour: typeColours[p.key] })) : [];
  const payKeys = a ? Object.keys(a.by_payment) : [];
  const payParts = a ? shares(payKeys.map((k) => ({ key: k, value: a.by_payment[k].orders }))).map((p, i) => ({ name: p.key === "gcash" ? "GCash" : p.key[0].toUpperCase() + p.key.slice(1), pct: p.pct, detail: `${p.value} order${p.value === 1 ? "" : "s"}`, colour: [C.espresso, C.latte, C.caramel][i % 3] })) : [];
  const custParts = a && a.customers ? shares([{ key: "back", value: a.returning_customers }, { key: "new", value: a.customers - a.returning_customers }]).map((p) => ({ name: p.key === "back" ? "Came back" : "First time", pct: p.pct, detail: `${p.value} customer${p.value === 1 ? "" : "s"}`, colour: p.key === "back" ? C.up : C.cream })) : [];
  const spark = series.length > 2 ? series.map((s) => s.revenue) : undefined;
  const sparkOrders = series.length > 2 ? series.map((s) => s.orders) : undefined;
  const rate = cancelRate(cur);
  const prevRate = prev ? cancelRate(prev) : 0;
  const rateDelta = prev && prev.total_orders ? { text: `${Math.abs(Math.round((rate - prevRate) * 10) / 10)} pts`, direction: rate === prevRate ? "flat" as const : rate > prevRate ? "up" as const : "down" as const, good: rate <= prevRate } : null;

  return (
    <>
      {error && <p role="alert" className="mt-4 text-danger">Some charts couldn&apos;t load: {error}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <TrendStat label="Paid revenue" value={formatPeso(cur.paid_revenue)} delta={prev ? percentDelta(cur.paid_revenue, prev.paid_revenue) : undefined} against={prev ? `from ${formatPeso(prev.paid_revenue)}` : against} spark={spark} />
        <TrendStat label="Paid orders" value={cur.paid_orders} delta={prev ? percentDelta(cur.paid_orders, prev.paid_orders) : undefined} against={against} spark={sparkOrders} />
        <TrendStat label="Average order" value={avg === null ? "–" : formatPeso(avg)} delta={avg !== null && prevAvg !== null ? percentDelta(avg, prevAvg) : prev ? null : undefined} against={against} hint={`Unpaid: ${formatPeso(r.unpaid_total)} in ${r.unpaid_orders} order${r.unpaid_orders === 1 ? "" : "s"}`} />
        <TrendStat label="Cancel rate" value={`${rate}%`} delta={prev ? rateDelta : undefined} against={against} hint={`${cur.cancelled_orders} of ${cur.total_orders} orders cancelled or rejected${r.refunded_orders ? ` · ${r.refunded_orders} refunded` : ""}`} />
      </dl>

      <section className="panel mt-4 p-5" aria-labelledby="rev-chart">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 id="rev-chart" className="font-semibold">Paid revenue by {bucket}</h3>
          {prevByIndex && <Legend items={[{ label: "This period", colour: C.caramel }, { label: "Period before", colour: C.cream }]} />}
        </div>
        {chart.every((d) => !d.current && !d.previous) ? (
          <p className="mt-3 text-warmgray">No paid orders in this period yet. Orders count here once they are marked paid.</p>
        ) : (
          <div className="mt-4"><CompareBars label={`Paid revenue by ${bucket}`} data={chart} /></div>
        )}
      </section>

      {a && (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <section className="panel p-5 lg:col-span-7" aria-labelledby="busy-hours">
              <div className="flex items-baseline justify-between gap-3"><h3 id="busy-hours" className="font-semibold">Busy hours</h3><span className="text-[0.8125rem] text-warmgray">orders per hour</span></div>
              <div className="mt-4"><BusyColumns label="Orders per hour of the day" data={hours} /></div>
              <p className="mt-2 text-[0.875rem] text-warmgray">{busyHour ? <>Busiest: <b className="text-espresso">{hourRange(busyHour.hour)}</b>. Plan an extra hand around then.</> : "No orders yet in this period."}</p>
            </section>
            <section className="panel p-5 lg:col-span-5" aria-labelledby="busy-days">
              <h3 id="busy-days" className="font-semibold">Busy days</h3>
              <div className="mt-4"><BusyColumns label="Orders per day of the week" data={week} /></div>
              <p className="mt-2 text-[0.875rem] text-warmgray">{busyDay ? <>Busiest: <b className="text-espresso">{busyDay.label}</b>{days(from, to) < 7 ? " (pick a longer period to compare days)" : ""}.</> : "No orders yet in this period."}</p>
            </section>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <section className="panel p-5" aria-labelledby="how-order"><h3 id="how-order" className="font-semibold">How customers order</h3><SplitBar label="Orders by type" parts={typeParts} /></section>
            <section className="panel p-5" aria-labelledby="how-pay"><h3 id="how-pay" className="font-semibold">How they pay</h3><SplitBar label="Orders by payment method" parts={payParts} /></section>
            <section className="panel p-5" aria-labelledby="customers">
              <h3 id="customers" className="font-semibold">Customers</h3>
              <p className="tabular mt-2 text-[1.75rem] leading-tight font-semibold">{a.customers}</p>
              <p className="text-[0.8125rem] text-warmgray">different phone numbers</p>
              <SplitBar label="New and returning customers" parts={custParts} />
            </section>
          </div>
        </>
      )}
    </>
  );
}

function hourRange(h: number) {
  const f = (x: number) => `${x % 12 === 0 ? 12 : x % 12}${x < 12 || x === 24 ? " AM" : " PM"}`;
  return `${f(h).replace(/ (AM|PM)$/, "")}–${f(h + 1)}`;
}
