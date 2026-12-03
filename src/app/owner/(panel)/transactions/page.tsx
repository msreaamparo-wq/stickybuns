import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPeso, PAYMENT_METHOD_LABEL } from "@/lib/format";
import { lastDays, manilaDayEnd, manilaDayStart } from "@/lib/order-filters";
import type { Order, Payment } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { Stat } from "@/components/owner/stat";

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
  const [{ data: payments, error }, { data: unpaid }, { data: people }] = await Promise.all([
    pq,
    supabase.from("sb_orders").select("id, order_number, customer_name, total, payment_method, status, created_at").eq("payment_status", "unpaid").neq("status", "cancelled").order("created_at", { ascending: false }).limit(100),
    supabase.from("sb_profiles").select("id, full_name").in("role", ["owner", "staff"]),
  ]);
  const rows = (payments ?? []) as Row[];
  const who = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  const paid = rows.filter((p) => p.payment_status === "paid");
  const refunds = rows.filter((p) => p.payment_status === "refunded");
  const sum = (l: Row[]) => l.reduce((a, p) => a + Number(p.amount), 0);
  const qs = new URLSearchParams({ from, to, ...(method ? { method } : {}) }).toString();

  return (
    <>
      <PanelHeader title="Transactions">
        <a href={`/owner/transactions/export?${qs}`} className="btn btn-secondary btn-sm">Export CSV</a>
      </PanelHeader>
      <form action="/owner/transactions" className="panel mb-6 flex flex-wrap items-end gap-4 p-4">
        <div><label htmlFor="t-from" className="field-label text-[0.875rem]">From</label><input id="t-from" type="date" name="from" defaultValue={from} className="input min-h-10 py-2" /></div>
        <div><label htmlFor="t-to" className="field-label text-[0.875rem]">To</label><input id="t-to" type="date" name="to" defaultValue={to} className="input min-h-10 py-2" /></div>
        <div>
          <label htmlFor="t-m" className="field-label text-[0.875rem]">Method</label>
          <select id="t-m" name="method" defaultValue={method ?? ""} className="input min-h-10 py-2">
            <option value="">All methods</option><option value="cash">Cash</option><option value="gcash">GCash</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary btn-sm">Apply</button>
      </form>
      {error && <p role="alert" className="mb-4 text-danger">{error.message}</p>}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Payments received" value={formatPeso(sum(paid))} hint={`${paid.length} payments`} />
        <Stat label="Refunds" value={formatPeso(sum(refunds))} hint={`${refunds.length} refunds`} />
        <Stat label="Net" value={formatPeso(sum(paid) - sum(refunds))} />
        <Stat label="Unpaid open orders" value={formatPeso((unpaid ?? []).reduce((a, o) => a + Number(o.total), 0))} hint={`${(unpaid ?? []).length} orders`} />
      </dl>

      <h2 className="mt-10 text-[1.5rem]">Payment records</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-warmgray">No payments in this period.</p>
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
        <p className="mt-3 text-warmgray">Every open order is paid.</p>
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
