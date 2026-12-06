import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPeso, PAYMENT_METHOD_LABEL } from "@/lib/format";
import { lastDays, manilaDayEnd, manilaDayStart } from "@/lib/order-filters";
import type { Order, Payment } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { C, CompareBars, Legend, SplitBar, TrendStat } from "@/components/owner/analytics-charts";
import { percentDelta, shares, unpaidAgeBuckets } from "@/lib/analytics";

export const metadata: Metadata = { title: "Transactions", robots: { index: false } };

type Row = Payment & { order: Pick<Order, "id" | "order_number" | "customer_name"> | null };

export default async function Transactions({ searchParams }: PageProps<"/owner/transactions">) {
  await requireRole(["owner"]);
  const sp = await searchParams;
  const fallback = lastDays(30);
  const from = typeof sp.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : fallback.from;
  const to = typeof sp.to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : fallback.to;
  const method = sp.method === "cash" || sp.method === "gcash" ? sp.method : undefined;
  const supabase = await createClient();

  let pq = supabase.from("sb_payments").select("*, order:sb_orders(id, order_number, customer_name)").gte("created_at", manilaDayStart(from)).lt("created_at", manilaDayEnd(to)).order("created_at", { ascending: false }).limit(500);
  if (method) pq = pq.eq("payment_method", method);
  const DAY = 86400_000;
  const fromMs = new Date(manilaDayStart(from)).getTime();
  const toMs = new Date(manilaDayEnd(to)).getTime();
  const nDays = Math.max(1, Math.round((toMs - fromMs) / DAY));
  const prevFrom = new Date(fromMs - nDays * DAY).toISOString();
  let prevQ = supabase.from("sb_payments").select("amount, payment_status, created_at").gte("created_at", prevFrom).lt("created_at", manilaDayStart(from)).limit(2000);
  if (method) prevQ = prevQ.eq("payment_method", method);
  const [{ data: payments, error }, { data: unpaid }, { data: people }, { data: prevPayments }] = await Promise.all([
    pq,
    supabase.from("sb_orders").select("id, order_number, customer_name, total, payment_method, status, created_at").eq("payment_status", "unpaid").neq("status", "cancelled").order("created_at", { ascending: false }).limit(100),
    supabase.from("sb_profiles").select("id, full_name").in("role", ["owner", "staff"]),
    prevQ,
  ]);
  const rows = (payments ?? []) as Row[];
  const who = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  const paid = rows.filter((p) => p.payment_status === "paid");
  const refunds = rows.filter((p) => p.payment_status === "refunded");
  const sum = (l: Row[]) => l.reduce((a, p) => a + Number(p.amount), 0);
  const prevRows = (prevPayments ?? []) as Pick<Row, "amount" | "payment_status" | "created_at">[];
  const prevIn = prevRows.filter((p) => p.payment_status === "paid").reduce((a, p) => a + Number(p.amount), 0);
  const prevOut = prevRows.filter((p) => p.payment_status === "refunded").reduce((a, p) => a + Number(p.amount), 0);
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
  const byDay = (list: { amount: number | string; payment_status: string; created_at: string }[], start: number) => {
    const m = new Map<string, number>();
    for (const p of list) if (p.payment_status === "paid") { const k = dayKey.format(new Date(p.created_at)); m.set(k, (m.get(k) ?? 0) + Number(p.amount)); }
    return Array.from({ length: nDays }, (_, i) => m.get(dayKey.format(new Date(start + i * DAY + 12 * 3600_000))) ?? 0);
  };
  const cur = byDay(rows, fromMs);
  const prev = byDay(prevRows, fromMs - nDays * DAY);
  const chart = cur.map((v, i) => ({
    label: new Date(fromMs + i * DAY + 12 * 3600_000).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" }),
    current: v,
    previous: prev[i],
  }));
  const methodParts = shares(["cash", "gcash"].map((k) => ({ key: k, value: sum(paid.filter((p) => p.payment_method === k)) }))).map((p) => ({
    name: PAYMENT_METHOD_LABEL[p.key as "cash" | "gcash"], pct: p.pct, detail: formatPeso(p.value), colour: p.key === "cash" ? C.espresso : C.latte,
  }));
  const byPerson = new Map<string, number>();
  for (const p of paid) { const n = (p.received_by && who.get(p.received_by)) || "Not recorded"; byPerson.set(n, (byPerson.get(n) ?? 0) + Number(p.amount)); }
  const personParts = shares([...byPerson].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, value: v }))).map((p, i) => ({
    name: p.key, pct: p.pct, detail: formatPeso(p.value), colour: [C.espresso, C.caramel, C.latte, C.beige][i % 4],
  }));
  const ageParts = shares(unpaidAgeBuckets((unpaid ?? []).map((o) => o.created_at))).map((p) => ({ name: p.key, pct: p.pct, detail: `${p.value} order${p.value === 1 ? "" : "s"}`, colour: p.key === "Over a day" ? C.down : p.key === "1 to 24 hours" ? C.caramel : C.latte }));
  const against = `vs the ${nDays} day${nDays === 1 ? "" : "s"} before`;
  const qs = new URLSearchParams({ from, to, ...(method ? { method } : {}) }).toString();

  return (
    <>
      <PanelHeader title="Transactions">
        <a href={`/owner/transactions/export?${qs}`} className="btn btn-secondary btn-sm">Export CSV</a>
      </PanelHeader>
      <form action="/owner/transactions" className="panel mb-6 flex flex-wrap items-end gap-4 p-4">
        <div><label htmlFor="t-from" className="field-label text-[0.875rem]">From</label><input id="t-from" type="date" name="from" defaultValue={from} className="input min-h-11 py-2" /></div>
        <div><label htmlFor="t-to" className="field-label text-[0.875rem]">To</label><input id="t-to" type="date" name="to" defaultValue={to} className="input min-h-11 py-2" /></div>
        <div>
          <label htmlFor="t-m" className="field-label text-[0.875rem]">Method</label>
          <select id="t-m" name="method" defaultValue={method ?? ""} className="input min-h-11 py-2">
            <option value="">All methods</option><option value="cash">Cash</option><option value="gcash">GCash</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Apply</button>
        {(typeof sp.from === "string" || typeof sp.to === "string" || method) && (
          <a href="/owner/transactions" className="btn btn-secondary">Reset</a>
        )}
      </form>
      {error && <p role="alert" className="mb-4 text-danger">{error.message}</p>}
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <TrendStat label="Payments received" value={formatPeso(sum(paid))} delta={percentDelta(sum(paid), prevIn)} against={against} hint={`${paid.length} payment${paid.length === 1 ? "" : "s"}`} />
        <TrendStat label="Refunds" value={formatPeso(sum(refunds))} delta={percentDelta(sum(refunds), prevOut, false)} against={against} hint={`${refunds.length} refund${refunds.length === 1 ? "" : "s"}`} />
        <TrendStat label="Net" value={formatPeso(sum(paid) - sum(refunds))} delta={percentDelta(sum(paid) - sum(refunds), prevIn - prevOut)} against={against} />
        <TrendStat label="Unpaid open orders" value={formatPeso((unpaid ?? []).reduce((a, o) => a + Number(o.total), 0))} hint={`${(unpaid ?? []).length} order${(unpaid ?? []).length === 1 ? "" : "s"} to collect`} />
      </dl>

      <section className="panel mt-4 p-5" aria-labelledby="money-in">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="money-in" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>Money in per day</h2>
          <Legend items={[{ label: "This period", colour: C.caramel }, { label: "Period before", colour: C.cream }]} />
        </div>
        {chart.every((d) => !d.current && !d.previous) ? (
          <p className="mt-3 py-8 text-center text-[0.9375rem] text-warmgray">No payments recorded in these dates.</p>
        ) : (
          <div className="mt-4"><CompareBars label="Payments received per day, this period and the period before" data={chart} /></div>
        )}
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <section className="panel p-5" aria-labelledby="by-method"><h2 id="by-method" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>Cash and GCash</h2><SplitBar label="Payments by method" parts={methodParts} /></section>
        <section className="panel p-5" aria-labelledby="by-person"><h2 id="by-person" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>Recorded by</h2><SplitBar label="Payments by the person who recorded them" parts={personParts} /></section>
        <section className="panel p-5" aria-labelledby="unpaid-age">
          <h2 id="unpaid-age" className="text-[0.9375rem] font-semibold" style={{ fontFamily: "var(--font-sans)" }}>How long unpaid orders have waited</h2>
          {ageParts.length ? <SplitBar label="Unpaid orders by how long they have waited" parts={ageParts} /> : <p className="mt-3 text-[0.9375rem] text-warmgray">Every open order is paid.</p>}
        </section>
      </div>

      <h2 className="mt-10 text-[1.5rem]">Payment records</h2>
      {rows.length === 0 ? (
        <EmptyState className="mt-3" title="No payments in this period">Pick a longer period above, or record a payment from an order.</EmptyState>
      ) : (
        <div className="panel mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[0.9375rem]">
            <thead className="border-b hairline text-[0.8125rem] text-warmgray">
              <tr><th scope="col" className="px-4 py-2.5 font-medium">Date</th><th scope="col" className="px-4 py-2.5 font-medium">Order</th><th scope="col" className="px-4 py-2.5 font-medium">Type</th><th scope="col" className="px-4 py-2.5 font-medium">Method</th><th scope="col" className="px-4 py-2.5 font-medium">Recorded by</th><th scope="col" className="px-4 py-2.5 text-right font-medium">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5">{formatDateTime(p.created_at)}</td>
                  <td className="px-4 py-2.5">{p.order ? <Link className="link tabular" href={`/owner/orders/${p.order.id}`}>{p.order.order_number}</Link> : "—"}<span className="block text-[0.8125rem] text-warmgray">{p.order?.customer_name}</span></td>
                  <td className="px-4 py-2.5">{p.payment_status === "refunded" ? <span className="text-danger">Refund</span> : "Payment"}{p.note && <span className="block text-[0.8125rem] text-warmgray">{p.note}</span>}</td>
                  <td className="px-4 py-2.5">{PAYMENT_METHOD_LABEL[p.payment_method]}{p.transaction_reference && <span className="tabular block text-[0.8125rem] text-warmgray">Ref {p.transaction_reference}</span>}</td>
                  <td className="px-4 py-2.5">{p.received_by ? who.get(p.received_by) ?? "—" : "—"}</td>
                  <td className={`tabular px-4 py-2.5 text-right ${p.payment_status === "refunded" ? "text-danger" : ""}`}>{p.payment_status === "refunded" ? "−" : ""}{formatPeso(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-10 text-[1.5rem]">Unpaid orders</h2>
      {(unpaid ?? []).length === 0 ? (
        <EmptyState className="mt-3" title="Every open order is paid" />
      ) : (
        <ul className="panel mt-3 divide-y divide-beige px-4 text-[0.9375rem]">
          {(unpaid ?? []).map((o) => (
            <li key={o.id} className="flex flex-wrap justify-between gap-3 py-2.5">
              <span><Link className="link tabular" href={`/owner/orders/${o.id}`}>{o.order_number}</Link> · {o.customer_name} · {o.status} · {formatDateTime(o.created_at)}</span>
              <span className="tabular">{formatPeso(o.total)} · {PAYMENT_METHOD_LABEL[o.payment_method as "cash" | "gcash"]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
