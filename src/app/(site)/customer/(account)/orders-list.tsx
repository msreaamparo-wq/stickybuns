import Link from "next/link";
import { formatDateTime, formatPeso, ORDER_TYPE_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";
import { OrderStatusBadge, PaymentBadge } from "@/components/status-badges";

export function CustomerOrdersList({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <div className="border-y hairline py-16 text-center">
        <p className="display text-2xl">No orders yet</p>
        <p className="mt-2 text-warmgray">Orders you place while signed in appear here.</p>
        <Link href="/menu" className="btn btn-primary mt-6">
          Browse the menu
        </Link>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-beige border-y hairline">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/order-tracking?order=${o.order_number}`}
            className="grid gap-2 py-5 transition-colors duration-200 hover:bg-cream/50 sm:grid-cols-[1.2fr_1fr_auto] sm:items-center sm:px-3"
          >
            <span>
              <span className="tabular block font-semibold">{o.order_number}</span>
              <span className="text-[0.9375rem] text-warmgray">
                {formatDateTime(o.created_at)} · {ORDER_TYPE_LABEL[o.order_type]}
              </span>
              {o.items && (
                <span className="mt-1 block truncate text-[0.9375rem]">
                  {o.items.map((i) => `${i.quantity}× ${i.product_name_snapshot}`).join(", ")}
                </span>
              )}
            </span>
            <span className="flex flex-wrap gap-2">
              <OrderStatusBadge status={o.status} />
              <PaymentBadge status={o.payment_status} />
            </span>
            <span className="tabular font-medium sm:text-right">{formatPeso(o.total)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
