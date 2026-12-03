import Link from "next/link";
import { formatDateTime, formatPeso, PAYMENT_METHOD_LABEL } from "@/lib/format";
import { FulfillmentDetails, OrderTypeTag } from "./fulfillment";
import type { Order } from "@/lib/types";
import { OrderStatusBadge, PaymentBadge } from "./status-badges";

/** Read-only order list for history and owner screens. */
export function OrdersTable({ orders, detailHref }: { orders: Order[]; detailHref?: (o: Order) => string }) {
  if (orders.length === 0) return <p className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">No orders match these filters.</p>;
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-[0.9375rem]">
        <thead className="border-b hairline text-[0.8125rem] text-warmgray">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Order</th>
            <th scope="col" className="px-4 py-3 font-medium">Customer</th>
            <th scope="col" className="px-4 py-3 font-medium">Items</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-beige">
          {orders.map((o) => (
            <tr key={o.id} className="align-top transition-colors duration-200 hover:bg-cream/40">
              <td className="px-4 py-3">
                {detailHref ? (
                  <Link href={detailHref(o)} className="link tabular font-semibold">{o.order_number}</Link>
                ) : (
                  <span className="tabular font-semibold">{o.order_number}</span>
                )}
                <span className="block text-[0.8125rem] text-warmgray">{formatDateTime(o.created_at)}</span>
                <span className="mt-1 block">
                  <OrderTypeTag type={o.order_type} table={o.table_number} />
                </span>
                <FulfillmentDetails order={o} className="mt-1 max-w-56 text-[0.8125rem]" />
              </td>
              <td className="px-4 py-3">
                {o.customer_name}
                <span className="tabular block text-[0.8125rem] text-warmgray">{o.customer_phone}</span>
              </td>
              <td className="max-w-xs px-4 py-3">
                {(o.items ?? []).map((i) => `${i.quantity}× ${i.product_name_snapshot}${i.variant_name_snapshot ? ` (${i.variant_name_snapshot})` : ""}`).join(", ")}
                {o.cancel_reason && <span className="block text-[0.8125rem] text-danger">Cancelled: {o.cancel_reason}</span>}
              </td>
              <td className="px-4 py-3">
                <span className="flex flex-wrap gap-1.5">
                  <OrderStatusBadge status={o.status} />
                  <PaymentBadge status={o.payment_status} />
                </span>
                <span className="block pt-1 text-[0.8125rem] text-warmgray">{PAYMENT_METHOD_LABEL[o.payment_method]}</span>
              </td>
              <td className="tabular px-4 py-3 text-right font-medium">{formatPeso(o.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
