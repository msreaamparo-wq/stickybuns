import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPeso } from "@/lib/format";
import { fillSeries, presetRange, salesReport, type Preset } from "@/lib/reports";
import { PanelHeader } from "@/components/dashboard-shell";
import { BarChart } from "@/components/owner/bar-chart";
import { Stat } from "@/components/owner/stat";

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
  const { report: r, error } = await salesReport(range.from, range.to, range.bucket);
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
              className={`rounded-xs px-3 py-2 text-[0.9375rem] transition-colors duration-200 ${preset === p.key ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>
              {p.label}
            </Link>
          ))}
        </nav>
        <form action="/owner/reports" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="range" value="custom" />
          <div>
            <label htmlFor="r-from" className="field-label text-[0.875rem]">From</label>
            <input id="r-from" name="from" type="date" required defaultValue={toDay(range.from)} className="input min-h-10 py-2" />
          </div>
          <div>
            <label htmlFor="r-to" className="field-label text-[0.875rem]">To</label>
            <input id="r-to" name="to" type="date" required defaultValue={toDay(new Date(range.to.getTime() - 1))} className="input min-h-10 py-2" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Show</button>
        </form>
      </div>

      <h2 className="text-[1.5rem]">{range.label}</h2>
      {error || !r ? (
        <p role="alert" className="mt-4 text-danger">The report couldn&apos;t load: {error}</p>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Paid revenue" value={formatPeso(r.paid_revenue)} hint={`${r.paid_orders} paid orders`} />
            <Stat label="Unpaid (open orders)" value={formatPeso(r.unpaid_total)} hint={`${r.unpaid_orders} orders`} />
            <Stat label="Refunds" value={formatPeso(r.refunded_total)} hint={`${r.refunded_orders} orders`} />
            <Stat label="Cancelled orders" value={r.cancelled_orders} hint={`of ${r.total_orders} orders`} />
          </dl>
          <section className="panel mt-8 p-5">
            <h3 className="font-semibold">Paid revenue by {range.bucket}</h3>
            {r.paid_orders === 0 ? (
              <p className="mt-3 text-warmgray">No paid orders in this period.</p>
            ) : (
              <div className="mt-4">
                <BarChart label={`Paid revenue by ${range.bucket}`} data={fillSeries(r.series, range.from, range.to, range.bucket).map((s) => ({ label: bucketLabel(s.bucket, range.bucket), value: s.revenue }))} />
              </div>
            )}
          </section>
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
