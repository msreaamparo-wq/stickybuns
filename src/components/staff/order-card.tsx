"use client";
import { useState, useTransition } from "react";
import { recordPayment, updateOrderStatus } from "@/app/actions/staff";
import {
  formatPeso,
  formatTime,
  NEXT_STATUS,
  PAYMENT_METHOD_LABEL,
  telHref,
} from "@/lib/format";
import type { LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { OrderStatusBadge, PaymentBadge } from "../status-badges";
import { OrderTypeTag, FulfillmentDetails } from "../fulfillment";
import { PhoneIcon } from "../icons";
import { STATUS_TONE } from "@/lib/status-tone";

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: "Accept order",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Complete order",
};

/** An sms: link that opens the device's messaging app with a ready-for-pickup message. */
function readyTextHref(order: LiveOrder) {
  const number = order.customer_phone.replace(/[^+\d]/g, "");
  const body =
    order.order_type === "delivery"
      ? `Hi ${order.customer_name}, your Stickybuns Cafe order ${order.order_number} is ready and will be on its way soon.`
      : `Hi ${order.customer_name}, your Stickybuns Cafe order ${order.order_number} is ready for pickup.`;
  return `sms:${number}?&body=${encodeURIComponent(body)}`;
}

function minutesAgo(iso: string) {
  const m = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  return m < 1 ? "just now" : m === 1 ? "1 min ago" : `${m} min ago`;
}

export function StaffOrderCard({
  order,
  canRecordPayments,
  highlight = false,
  compact = false,
  onDone,
}: {
  order: LiveOrder;
  canRecordPayments: boolean;
  highlight?: boolean;
  /** Narrow board columns: the column names the status, so the card drops repeats. */
  compact?: boolean;
  onDone?: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"idle" | "reject" | "pay">("idle");
  const [reason, setReason] = useState("");
  const [received, setReceived] = useState("");
  const [reference, setReference] = useState("");
  const [change, setChange] = useState<number | null>(null);

  const next = NEXT_STATUS[order.status].filter((s) => s !== "cancelled");
  const canCancel = NEXT_STATUS[order.status].includes("cancelled");
  const total = Number(order.total);

  function act(status: OrderStatus, why?: string) {
    setError(null);
    start(async () => {
      const res = await updateOrderStatus({
        orderId: order.id,
        status: status as Exclude<OrderStatus, "pending">,
        reason: why,
      });
      if (!res.ok) setError(res.error);
      else {
        setMode("idle");
        setReason("");
        onDone?.();
      }
    });
  }

  function pay() {
    setError(null);
    const amount = Number(received);
    if (
      order.payment_method === "cash" &&
      (!received || Number.isNaN(amount) || amount < total)
    ) {
      setError(
        `Enter the amount received. It must be at least ${formatPeso(total)}.`,
      );
      return;
    }
    start(async () => {
      const res = await recordPayment({
        orderId: order.id,
        method: order.payment_method,
        amountReceived: order.payment_method === "cash" ? amount : undefined,
        reference: order.payment_method === "gcash" ? reference : undefined,
      });
      if (!res.ok) setError(res.error);
      else {
        setChange(res.data?.change ?? null);
        setMode("idle");
        onDone?.();
      }
    });
  }

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[#e6d6bd] bg-[#fffdf9] p-4 pl-5 transition-shadow duration-200 ${highlight ? "ring-2 ring-caramel ring-offset-2 ring-offset-ivory" : ""}`}
      aria-label={`Order ${order.order_number}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[5px]"
        style={{ background: STATUS_TONE[order.status].strip }}
      />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="tabular text-[1.125rem] font-semibold tracking-[0.01em]">
            {order.order_number}
          </p>
          <p className="text-[0.875rem] text-warmgray">
            {formatTime(order.created_at)}, {minutesAgo(order.created_at)}
          </p>
          <p className="mt-2">
            <OrderTypeTag type={order.order_type} table={order.table_number} />
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {!compact && <OrderStatusBadge status={order.status} />}
          <PaymentBadge status={order.payment_status} />
        </div>
      </header>

      <div className="mt-4 grid gap-1 text-[0.9375rem]">
        <p>
          <span className="font-semibold">{order.customer_name}</span>
          <a
            href={telHref(order.customer_phone)}
            className="link tabular ml-2 inline-flex items-center gap-1"
          >
            <PhoneIcon size={14} /> {order.customer_phone}
          </a>
        </p>
        {!(compact && order.payment_method === "cash") && (
          <p className="text-warmgray">
            {PAYMENT_METHOD_LABEL[order.payment_method]}
          </p>
        )}
        <FulfillmentDetails order={order} />
      </div>

      <ul className="mt-4 divide-y divide-beige border-y hairline text-[0.9375rem]">
        {order.items.map((it) => (
          <li key={it.id} className="flex justify-between gap-3 py-2">
            <span>
              <span className="tabular font-semibold">{it.quantity}×</span>{" "}
              {it.product_name_snapshot}
              {it.variant_name_snapshot && (
                <span className="text-warmgray">
                  {" "}
                  · {it.variant_name_snapshot}
                </span>
              )}
              {it.instructions && (
                <span className="block text-[0.875rem] text-caramel">
                  Note: {it.instructions}
                </span>
              )}
            </span>
            {!compact && (
              <span className="tabular text-warmgray">
                {formatPeso(it.subtotal)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {order.special_instructions && (
        <p className="mt-3 rounded-xs bg-[#f8efdc] px-3 py-2 text-[0.9375rem] text-warning">
          Order note: {order.special_instructions}
        </p>
      )}
      {Number(order.delivery_fee) > 0 && (
        <p className="mt-3 flex justify-between text-[0.9375rem] text-warmgray">
          <span>Includes delivery fee</span>
          <span className="tabular">{formatPeso(order.delivery_fee)}</span>
        </p>
      )}
      <p className="mt-3 flex justify-between text-lg font-semibold">
        <span>Total</span>
        <span className="tabular">{formatPeso(total)}</span>
      </p>
      {change !== null && (
        <p
          role="status"
          className="mt-2 rounded-xs bg-[#e6efe3] px-3 py-2 text-success"
        >
          Payment recorded. Change:{" "}
          <strong className="tabular">{formatPeso(change)}</strong>
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[0.9375rem] text-danger">
          {error}
        </p>
      )}

      {mode === "reject" && (
        <div className="mt-4">
          <label htmlFor={`reason-${order.id}`} className="field-label">
            Reason for {order.status === "pending" ? "rejecting" : "cancelling"}
          </label>
          <input
            id={`reason-${order.id}`}
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Item sold out, café closing early"
            maxLength={300}
            autoFocus
          />
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={pending || reason.trim().length < 3}
              onClick={() => act("cancelled", reason)}
            >
              {order.status === "pending" ? "Reject order" : "Cancel order"}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMode("idle")}
            >
              Keep order
            </button>
          </div>
        </div>
      )}

      {mode === "pay" && (
        <div className="mt-4 space-y-3">
          {order.payment_method === "cash" ? (
            <div>
              <label htmlFor={`recv-${order.id}`} className="field-label">
                Cash received
              </label>
              <input
                id={`recv-${order.id}`}
                type="number"
                inputMode="decimal"
                min={total}
                step="0.01"
                className="input tabular"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
                autoFocus
              />
              {Number(received) >= total && (
                <p className="field-hint tabular">
                  Change: {formatPeso(Number(received) - total)}
                </p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor={`ref-${order.id}`} className="field-label">
                GCash reference number
              </label>
              <input
                id={`ref-${order.id}`}
                className="input tabular"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
              <p className="field-hint">
                Only record it after you see the payment in the café&apos;s
                GCash.
              </p>
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={pending}
              onClick={pay}
            >
              Record payment
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMode("idle")}
            >
              Back
            </button>
          </div>
        </div>
      )}

      {mode === "idle" && (
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          {next.map((s) => {
            const needsPay =
              s === "completed" && order.payment_status !== "paid";
            return (
              <button
                key={s}
                type="button"
                className="btn btn-primary btn-sm min-w-[9rem] flex-1"
                disabled={pending || needsPay}
                title={needsPay ? "Record the payment first" : undefined}
                onClick={() => act(s)}
              >
                {ACTION_LABEL[s]}
              </button>
            );
          })}
          {order.status === "ready" && order.order_type !== "dine_in" && (
            // Free: opens the staff phone's own messaging app with the text filled in. No SMS service is used.
            <a href={readyTextHref(order)} className="btn btn-secondary btn-sm">
              Text customer
            </a>
          )}
          {canRecordPayments &&
            order.payment_status === "unpaid" &&
            order.status !== "cancelled" && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pending}
                onClick={() => setMode("pay")}
              >
                Record payment
              </button>
            )}
          {canCancel && (
            <button
              type="button"
              className="btn btn-quiet ml-auto self-center text-[0.875rem] text-danger"
              onClick={() => setMode("reject")}
            >
              {order.status === "pending" ? "Reject" : "Cancel"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
