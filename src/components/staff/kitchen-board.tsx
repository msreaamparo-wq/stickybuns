"use client";
import { useState, useTransition } from "react";
import { updateOrderStatus } from "@/app/actions/staff";
import { formatElapsed, ORDER_TYPE_LABEL } from "@/lib/format";
import { FulfillmentDetails } from "../fulfillment";
import { useLiveOrders, type LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { LiveIndicator } from "./live-indicator";
import { STATUS_TONE } from "@/lib/status-tone";
import { useNewOrderAlert } from "./staff-board";

const STATUSES: OrderStatus[] = ["confirmed", "preparing", "ready"];

function elapsed(iso: string) {
  return Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
}

function KitchenTile({
  order,
  onDone,
}: {
  order: LiveOrder;
  onDone: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const next: OrderStatus | null =
    order.status === "confirmed"
      ? "preparing"
      : order.status === "preparing"
        ? "ready"
        : null;
  const mins = elapsed(order.created_at);
  return (
    <article
      aria-label={`Order ${order.order_number}`}
      className="relative flex flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[#e6d6bd] bg-[#fffdf9] p-5 pl-6"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[5px]"
        style={{ background: STATUS_TONE[order.status].strip }}
      />
      <header className="flex items-baseline justify-between gap-3">
        <p className="tabular text-[1.5rem] font-semibold leading-none">
          {order.order_number.slice(-5)}
        </p>
        <p
          className={`tabular text-[0.875rem] ${mins >= 15 && order.status !== "ready" ? "font-semibold text-danger" : "text-warmgray"}`}
        >
          {formatElapsed(order.created_at)}
        </p>
      </header>
      <p className="mt-1.5 text-[0.875rem] text-warmgray">
        {ORDER_TYPE_LABEL[order.order_type]} · {order.customer_name}
      </p>
      {order.order_type === "pickup" && order.pickup_at && (
        <FulfillmentDetails order={order} className="mt-1 text-[0.875rem]" />
      )}
      <ul className="mt-3 space-y-1.5 text-[1.25rem] leading-snug">
        {order.items.map((it) => (
          <li key={it.id}>
            <span className="tabular font-semibold">{it.quantity}×</span>{" "}
            {it.product_name_snapshot}
            {it.variant_name_snapshot && (
              <span className="text-caramel"> {it.variant_name_snapshot}</span>
            )}
            {it.instructions && (
              <span className="mt-1 block rounded-[var(--radius-xs)] bg-[#f8efdc] px-3 py-1.5 text-[0.9375rem] text-warning">
                Note: {it.instructions}
              </span>
            )}
          </li>
        ))}
      </ul>
      {order.special_instructions && (
        <p className="mt-3 rounded-[var(--radius-xs)] bg-[#f8efdc] px-3 py-2 text-[0.9375rem] text-warning">
          {order.special_instructions}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
      <div className="mt-auto pt-4">
        {next ? (
          <button
            type="button"
            disabled={pending}
            className="btn btn-primary w-full py-3.5 text-base"
            onClick={() =>
              start(async () => {
                const res = await updateOrderStatus({
                  orderId: order.id,
                  status: next as "preparing" | "ready",
                });
                if (!res.ok) setError(res.error);
                else onDone();
              })
            }
          >
            {next === "preparing" ? "Start preparing" : "Mark ready"}
          </button>
        ) : (
          <p className="rounded-full bg-[#e6efe3] py-3 text-center font-semibold text-success">
            Ready for pickup or serving
          </p>
        )}
      </div>
    </article>
  );
}

const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "To make" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
];

/** The kitchen screen: accepted orders in three columns, large item text, one button per card. */
export function KitchenBoard() {
  const { orders, loading, error, connected, reload, newIds } = useLiveOrders({
    statuses: STATUSES,
  });
  useNewOrderAlert(newIds.length);
  const sorted = [...orders].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  return (
    <div data-kitchen>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <p className="text-[0.875rem] text-warmgray">
          Accepted orders only. New orders are accepted on Incoming orders.
        </p>
      </div>
      {error && (
        <p role="alert" className="mb-4 text-danger">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-warmgray">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="rounded-[var(--radius-sm)] border border-dashed border-beige p-12 text-center text-xl text-warmgray">
          Nothing to prepare right now.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {COLUMNS.map((c) => {
            const list = sorted.filter((o) => o.status === c.status);
            return (
              <section
                key={c.status}
                aria-labelledby={`k-${c.status}`}
                className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-[#f5ede0] p-3"
              >
                <h2
                  id={`k-${c.status}`}
                  className="flex items-center justify-between px-1 text-[0.9375rem] font-semibold"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  {c.label}
                  <span
                    className="tabular rounded-full px-2 text-[0.75rem] leading-5 font-semibold"
                    style={{
                      background: STATUS_TONE[c.status].strip,
                      color: STATUS_TONE[c.status].ink,
                    }}
                  >
                    {list.length}
                  </span>
                </h2>
                {list.length === 0 ? (
                  <p className="rounded-[var(--radius-xs)] border border-dashed border-beige px-3 py-6 text-center text-[0.875rem] text-warmgray">
                    None right now
                  </p>
                ) : (
                  list.map((o) => (
                    <KitchenTile
                      key={o.id}
                      order={o}
                      onDone={() => void reload()}
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
