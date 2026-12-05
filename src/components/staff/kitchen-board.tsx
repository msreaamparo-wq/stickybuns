"use client";
import { useState, useTransition } from "react";
import { updateOrderStatus } from "@/app/actions/staff";
import { formatTime, ORDER_TYPE_LABEL } from "@/lib/format";
import { FulfillmentDetails } from "../fulfillment";
import { useLiveOrders, type LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { LiveIndicator } from "./live-indicator";
import { useNewOrderAlert } from "./staff-board";

const STATUSES: OrderStatus[] = ["confirmed", "preparing", "ready"];

function elapsed(iso: string) {
  return Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
}

// Button colours on the dark screen, brighter than the light-theme strips so they read at a distance.
const DARK_TONE: Partial<Record<OrderStatus, string>> = {
  confirmed: "#9b7fd0",
  preparing: "#5b93d6",
  ready: "#5fbf78",
};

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
  const tone = DARK_TONE[order.status] ?? "#c9945e";
  return (
    <article
      aria-label={`Order ${order.order_number}`}
      className={`relative flex flex-col overflow-hidden rounded-[18px] bg-[#2a1a11] p-5 pl-6 ${order.status === "ready" ? "opacity-85" : ""}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[6px]"
        style={{ background: tone }}
      />
      <header className="flex items-baseline justify-between gap-3">
        <p className="tabular text-[1.75rem] font-semibold leading-none">
          {order.order_number.slice(-5)}
        </p>
        <p
          className={`tabular text-[0.9375rem] ${mins >= 15 && order.status !== "ready" ? "font-semibold text-[#ff8a75]" : "text-cream/60"}`}
        >
          {formatTime(order.created_at)} · {mins} min
        </p>
      </header>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.9375rem] text-cream/70">
        {ORDER_TYPE_LABEL[order.order_type]} · {order.customer_name}
      </p>
      {order.order_type === "pickup" && order.pickup_at && (
        <FulfillmentDetails
          order={order}
          className="mt-1 text-[0.9375rem] text-cream/80"
        />
      )}
      <ul className="mt-4 space-y-2 text-[1.375rem] leading-snug">
        {order.items.map((it) => (
          <li key={it.id}>
            <span className="tabular font-semibold">{it.quantity}×</span>{" "}
            {it.product_name_snapshot}
            {it.variant_name_snapshot && (
              <span className="text-[#e9cfa6]">
                {" "}
                {it.variant_name_snapshot}
              </span>
            )}
            {it.instructions && (
              <span className="mt-1 block rounded-[10px] bg-[#3a2617] px-3 py-1.5 text-base text-[#f3c98d]">
                Note: {it.instructions}
              </span>
            )}
          </li>
        ))}
      </ul>
      {order.special_instructions && (
        <p className="mt-3 rounded-[10px] bg-[#3a2617] px-3 py-2 text-[#f3c98d]">
          {order.special_instructions}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[#ff8a75]">
          {error}
        </p>
      )}
      <div className="mt-auto pt-5">
        {next ? (
          <button
            type="button"
            disabled={pending}
            className="btn w-full py-4 text-[1.0625rem] font-semibold text-[#1a0f09] disabled:opacity-60"
            style={{
              background:
                DARK_TONE[next === "preparing" ? "confirmed" : "preparing"],
            }}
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
          <p className="rounded-full py-3 text-center font-semibold text-[#9fe0ad]">
            Ready: waiting for pickup or serving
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

/** The counter screen: dark, large type, one column per stage, for a tablet in the kitchen. */
export function KitchenBoard() {
  const { orders, loading, error, connected, reload, newIds } = useLiveOrders({
    statuses: STATUSES,
  });
  useNewOrderAlert(newIds.length);
  const sorted = [...orders].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  return (
    <div
      data-kitchen
      className="-mx-4 -my-8 min-h-[calc(100dvh-64px)] bg-[#1a0f09] px-4 py-8 text-ivory sm:-mx-8 sm:px-8 lg:-mx-10 lg:min-h-dvh lg:px-10"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[2.25rem] leading-tight text-ivory">Kitchen</h1>
        <LiveIndicator connected={connected} dark />
      </div>
      <p className="-mt-3 mb-6 text-[0.875rem] text-cream/60">
        Accepted orders only. New orders are accepted on Incoming orders.
      </p>
      {error && (
        <p role="alert" className="mb-4 text-[#ff8a75]">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-cream/70">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="rounded-[18px] border border-dashed border-cream/20 p-12 text-center text-xl text-cream/70">
          Nothing to prepare right now.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {COLUMNS.map((c) => {
            const list = sorted.filter((o) => o.status === c.status);
            return (
              <section
                key={c.status}
                aria-labelledby={`k-${c.status}`}
                className="flex min-w-0 flex-col gap-3"
              >
                <h2
                  id={`k-${c.status}`}
                  className="text-[0.9375rem] font-semibold tracking-[0.04em] text-[#e9cfa6]"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  {c.label} · {list.length}
                </h2>
                {list.length === 0 ? (
                  <p className="rounded-[18px] border border-dashed border-cream/15 px-4 py-8 text-center text-cream/50">
                    None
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
