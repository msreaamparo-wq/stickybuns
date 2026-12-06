import Link from "next/link";
import { formatDateTime, formatPeso, PAYMENT_METHOD_LABEL } from "@/lib/format";
import { FulfillmentDetails, OrderTypeTag } from "./fulfillment";
import type { Order } from "@/lib/types";
import { OrderStatusBadge, PaymentBadge } from "./status-badges";

const itemsLine = (o: Order) =>
  (o.items ?? []).map((i) => `${i.quantity}× ${i.product_name_snapshot}${i.variant_name_snapshot ? ` (${i.variant_name_snapshot})` : ""}`).join(", ");

/**
 * Read-only order list for history and owner screens: cards on phones (status first, nothing
 * hidden off-screen), a table from tablet width up.
 */
export function OrdersTable({ orders, detailHref, empty = "No orders match these filters." }: { orders: Order[]; detailHref?: (o: Order) => string; empty?: React.ReactNode }) {
  if (orders.length === 0) return <div className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">{empty}</div>;
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {orders.map((o) => (
          <li key={o.id} className="panel p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                {detailHref ? (
                  <Link href={detailHref(o)} className="link tabular inline-flex min-h-11 items-center text-lg font-semibold">{o.order_number}</Link>
                ) : (
                  <span className="tabular text-lg font-semibold">{o.order_number}</span>
                )}
                <span className="block text-[0.8125rem] text-warmgray">{formatDateTime(o.created_at)}</span>
              </div>
              <span className="flex flex-wrap justify-end gap-1.5">
                <OrderStatusBadge status={o.status} />
                <PaymentBadge status={o.payment_status} />
              </span>
            </div>
            <p className="mt-3 text-[0.9375rem]">
              <span className="font-medium">{o.customer_name}</span>
              <span className="tabular ml-2 text-warmgray">{o.customer_phone}</span>
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.875rem] text-warmgray">
              <OrderTypeTag type={o.order_type} table={o.table_number} />
              <span>{PAYMENT_METHOD_LABEL[o.payment_method]}</span>
            </p>
            <FulfillmentDetails order={o} className="mt-1 text-[0.8125rem]" />
            <p className="mt-2 text-[0.9375rem]">{itemsLine(o)}</p>
            {o.cancel_reason && <p className="mt-1 text-[0.8125rem] text-danger">Cancelled: {o.cancel_reason}</p>}
            <p className="tabular mt-3 flex justify-between border-t hairline pt-2 font-medium">
              <span className="text-warmgray">Total</span>
              <span>{formatPeso(o.total)}</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="panel hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[0.9375rem]">
          <thead className="border-b hairline text-[0.8125rem] text-warmgray">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Order</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Customer</th>
              <th scope="col" className="px-4 py-3 font-medium">Items</th>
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
                  <span className="flex flex-wrap gap-1.5">
                    <OrderStatusBadge status={o.status} />
                    <PaymentBadge status={o.payment_status} />
                  </span>
                  <span className="block pt-1 text-[0.8125rem] text-warmgray">{PAYMENT_METHOD_LABEL[o.payment_method]}</span>
                </td>
                <td className="px-4 py-3">
                  {o.customer_name}
                  <span className="tabular block text-[0.8125rem] text-warmgray">{o.customer_phone}</span>
                </td>
                <td className="max-w-xs px-4 py-3">
                  {itemsLine(o)}
                  {o.cancel_reason && <span className="block text-[0.8125rem] text-danger">Cancelled: {o.cancel_reason}</span>}
                </td>
                <td className="tabular px-4 py-3 text-right font-medium">{formatPeso(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
