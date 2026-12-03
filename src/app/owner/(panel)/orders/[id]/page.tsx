import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatPeso, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/lib/format";
import type { LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus, Payment } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { OwnerOrderActions } from "@/components/owner/order-actions";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

export default async function OwnerOrderDetail({ params }: PageProps<"/owner/orders/[id]">) {
  await requireRole(["owner"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: order }, { data: history }, { data: payments }, { data: people }] = await Promise.all([
    supabase.from("sb_orders").select("*, items:sb_order_items(*)").eq("id", id).maybeSingle(),
    supabase.from("sb_order_status_history").select("*").eq("order_id", id).order("created_at"),
    supabase.from("sb_payments").select("*").eq("order_id", id).order("created_at"),
    supabase.from("sb_profiles").select("id, full_name, role").in("role", ["owner", "staff"]),
  ]);
  if (!order) notFound();
  const who = new Map((people ?? []).map((p) => [p.id as string, `${p.full_name || "Unnamed"} (${p.role})`]));

  return (
    <>
      <p className="mb-2">
        <Link href="/owner/orders" className="btn btn-quiet text-[0.9375rem]">Back to orders</Link>
      </p>
      <PanelHeader title={`Order ${order.order_number}`} />
      <div className="grid gap-8 xl:grid-cols-[1.2fr_1fr]">
        <OwnerOrderActions order={order as LiveOrder} />
        <div className="space-y-8">
          <section className="panel p-5">
            <h2 className="text-xl">Status history</h2>
            <ol className="mt-4 space-y-3 text-[0.9375rem]">
              {(history ?? []).map((h) => (
                <li key={h.id} className="border-l-2 border-beige pl-3">
                  <p>
                    {h.previous_status ? `${ORDER_STATUS_LABEL[h.previous_status as OrderStatus]} → ` : ""}
                    <strong>{ORDER_STATUS_LABEL[h.new_status as OrderStatus]}</strong>
                  </p>
                  <p className="text-[0.8125rem] text-warmgray">
                    {formatDateTime(h.created_at)} · {h.changed_by ? who.get(h.changed_by) ?? "Customer" : "Customer"}
                    {h.reason && ` · ${h.reason}`}
                  </p>
                </li>
              ))}
            </ol>
          </section>
          <section className="panel p-5">
            <h2 className="text-xl">Payments</h2>
            {(payments ?? []).length === 0 ? (
              <p className="mt-3 text-[0.9375rem] text-warmgray">No payment recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-beige text-[0.9375rem]">
                {(payments as Payment[]).map((p) => (
                  <li key={p.id} className="py-2">
                    <p className="flex justify-between">
                      <span>
                        {p.payment_status === "refunded" ? "Refund" : "Payment"} · {PAYMENT_METHOD_LABEL[p.payment_method]}
                      </span>
                      <span className="tabular">{formatPeso(p.amount)}</span>
                    </p>
                    <p className="text-[0.8125rem] text-warmgray">
                      {formatDateTime(p.created_at)} · {p.received_by ? who.get(p.received_by) ?? "Staff" : "—"}
                      {p.amount_received !== null && ` · received ${formatPeso(p.amount_received)}, change ${formatPeso(p.change_given)}`}
                      {p.transaction_reference && ` · ref ${p.transaction_reference}`}
                      {p.note && ` · ${p.note}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
