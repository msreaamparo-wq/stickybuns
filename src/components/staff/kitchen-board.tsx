"use client";
import { useState, useTransition } from "react";
import { updateOrderStatus } from "@/app/actions/staff";
import { formatTime, ORDER_STATUS_LABEL } from "@/lib/format";
import { FulfillmentDetails, OrderTypeTag } from "../fulfillment";
import { useLiveOrders, type LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { LiveIndicator } from "./live-indicator";
import { useNewOrderAlert } from "./staff-board";

const STATUSES: OrderStatus[] = ["confirmed", "preparing", "ready"];

function elapsed(iso: string) {
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}

function KitchenTile({ order, onDone }: { order: LiveOrder; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const next: OrderStatus | null = order.status === "confirmed" ? "preparing" : order.status === "preparing" ? "ready" : null;
  const mins = elapsed(order.created_at);
  return (
    <article
      className={`flex flex-col rounded-sm border-2 bg-[#fffdf9] p-5 ${
        order.status === "ready" ? "border-success/50 opacity-80" : order.status === "preparing" ? "border-[#2f557a]/40" : "border-beige"
      }`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <p className="tabular text-2xl font-semibold">{order.order_number.slice(-5)}</p>
        <p className={`tabular text-[0.9375rem] ${mins >= 15 && order.status !== "ready" ? "font-semibold text-danger" : "text-warmgray"}`}>
          {formatTime(order.created_at)} · {mins} min
        </p>
      </header>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.9375rem] text-warmgray">
        <OrderTypeTag type={order.order_type} table={order.table_number} />
        <span>{order.customer_name}</span>
      </p>
      {order.order_type === "pickup" && order.pickup_at && <FulfillmentDetails order={order} className="mt-1 text-[0.9375rem]" />}
      <ul className="mt-4 space-y-2 text-lg">
        {order.items.map((it) => (
          <li key={it.id}>
            <span className="tabular font-semibold">{it.quantity}×</span> {it.product_name_snapshot}
            {it.variant_name_snapshot && <span className="text-warmgray"> · {it.variant_name_snapshot}</span>}
            {it.instructions && <span className="block text-base font-medium text-caramel">→ {it.instructions}</span>}
          </li>
        ))}
      </ul>
      {order.special_instructions && <p className="mt-3 rounded-xs bg-[#f8efdc] px-3 py-2 text-warning">{order.special_instructions}</p>}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
      <div className="mt-auto pt-5">
        {next ? (
          <button
            type="button"
            disabled={pending}
            className="btn btn-primary w-full py-4 text-base"
            onClick={() =>
              start(async () => {
                const res = await updateOrderStatus({ orderId: order.id, status: next as "preparing" | "ready" });
                if (!res.ok) setError(res.error);
                else onDone();
              })
            }
          >
            {next === "preparing" ? "Start preparing" : "Mark ready"}
          </button>
        ) : (
          <p className="text-center font-semibold text-success">{ORDER_STATUS_LABEL.ready}: waiting for pickup or serving</p>
        )}
      </div>
    </article>
  );
}

export function KitchenBoard() {
  const { orders, loading, error, connected, reload, newIds } = useLiveOrders({ statuses: STATUSES });
  useNewOrderAlert(newIds.length);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <p className="text-[0.875rem] text-warmgray">Shows accepted orders. New orders are accepted on the Incoming orders screen.</p>
      </div>
      {error && <p role="alert" className="mb-4 text-danger">{error}</p>}
      {loading ? (
        <p className="text-warmgray">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="rounded-sm border border-dashed border-beige p-12 text-center text-xl text-warmgray">Nothing to prepare right now.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[...orders]
            .sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || a.created_at.localeCompare(b.created_at))
            .map((o) => (
              <KitchenTile key={o.id} order={o} onDone={() => void reload()} />
            ))}
        </div>
      )}
    </div>
  );
}
