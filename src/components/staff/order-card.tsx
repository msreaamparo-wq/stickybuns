"use client";
import { useState, useTransition } from "react";
import { recordPayment, updateOrderStatus } from "@/app/actions/staff";
import {
  formatElapsed,
  formatPeso,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  PAYMENT_STATUS_LABEL,
  formatTime,
  NEXT_STATUS,
  PAYMENT_METHOD_LABEL,
  telHref,
} from "@/lib/format";
import type { LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { FulfillmentDetails } from "../fulfillment";
import { CupIcon, PastryBoxIcon, PhoneIcon, ScooterIcon } from "../icons";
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

function TypeIcon({ type }: { type: LiveOrder["order_type"] }) {
  const props = { size: 14, className: "shrink-0" };
  return type === "delivery" ? (
    <ScooterIcon {...props} />
  ) : type === "dine_in" ? (
    <CupIcon {...props} />
  ) : (
    <PastryBoxIcon {...props} />
  );
}

const minutesSince = (iso: string) =>
  (Date.now() - new Date(iso).getTime()) / 60000;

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
      className={`relative flex flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[#e6d6bd] bg-[#fffdf9] p-4 pl-5 transition-shadow duration-200 ${highlight ? "ring-2 ring-caramel ring-offset-2 ring-offset-[#f3ebdf]" : ""}`}
      aria-label={`Order ${order.order_number}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[5px]"
        style={{ background: STATUS_TONE[order.status].strip }}
      />
      <header className="flex items-baseline justify-between gap-3">
        <p
          className="tabular text-[1.0625rem] font-semibold tracking-[0.01em]"
          title={order.order_number}
        >
          {compact ? (
            <>
              <span className="sr-only">{order.order_number}</span>
              <span aria-hidden="true">#{order.order_number.slice(-5)}</span>
            </>
          ) : (
            order.order_number
          )}
        </p>
        <p
          className={`tabular shrink-0 text-[0.8125rem] ${
            order.status !== "ready" && minutesSince(order.created_at) >= 30
              ? "font-semibold text-danger"
              : "text-warmgray"
          }`}
          title={formatTime(order.created_at)}
        >
          {formatElapsed(order.created_at)}
        </p>
      </header>
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] text-warmgray">
        <TypeIcon type={order.order_type} />
        <span>
          {ORDER_TYPE_LABEL[order.order_type]}
          {order.order_type === "dine_in" && order.table_number
            ? `, table ${order.table_number}`
            : ""}
        </span>
        {!compact && (
          <>
            <span aria-hidden="true">·</span>
            <span>{ORDER_STATUS_LABEL[order.status]}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span
          className={`font-semibold ${order.payment_status === "paid" ? "text-success" : "text-warning"}`}
        >
          {PAYMENT_STATUS_LABEL[order.payment_status]}
        </span>
        {order.payment_method !== "cash" && (
          <>
            <span aria-hidden="true">·</span>
            <span>{PAYMENT_METHOD_LABEL[order.payment_method]}</span>
          </>
        )}
      </p>

      <p className="mt-2.5 flex min-w-0 items-start justify-between gap-2 text-[0.9375rem]">
        <span className={`font-semibold ${compact ? "" : "truncate"}`}>
          {order.customer_name}
        </span>
        <a
          href={telHref(order.customer_phone)}
          className={
            compact
              ? "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-caramel hover:bg-beige/60"
              : "link tabular inline-flex shrink-0 items-center gap-1 text-[0.8125rem]"
          }
          aria-label={`Call ${order.customer_name}, ${order.customer_phone}`}
          title={order.customer_phone}
        >
          <PhoneIcon size={compact ? 15 : 13} />
          {!compact && order.customer_phone}
        </a>
      </p>
      {(order.order_type === "delivery" || order.pickup_at) && (
        <FulfillmentDetails order={order} className="mt-1 text-[0.8125rem]" />
      )}

      <ul className="mt-3 space-y-1 text-[0.9375rem]">
        {order.items.map((it) => (
          <li key={it.id} className="flex justify-between gap-3">
            <span className="min-w-0">
              <span className="tabular font-semibold">{it.quantity}×</span>{" "}
              {it.product_name_snapshot}
              {it.variant_name_snapshot && (
                <span className="text-warmgray">
                  {" "}
                  · {it.variant_name_snapshot}
                </span>
              )}
              {it.instructions && (
                <span className="block text-[0.8125rem] text-caramel">
                  Note: {it.instructions}
                </span>
              )}
            </span>
            {!compact && (
              <span className="tabular shrink-0 text-warmgray">
                {formatPeso(it.subtotal)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {order.special_instructions && (
        <p className="mt-2 rounded-[var(--radius-xs)] bg-[#f8efdc] px-2.5 py-1.5 text-[0.8125rem] text-warning">
          {order.special_instructions}
        </p>
      )}
      {!(mode === "idle" && next.length > 0) && (
        <p className="mt-3 flex items-baseline justify-between border-t hairline pt-2.5 font-semibold">
          <span>
            Total
            {Number(order.delivery_fee) > 0 && (
              <span className="ml-1.5 text-[0.75rem] font-normal text-warmgray">
                incl. {formatPeso(order.delivery_fee)} delivery
              </span>
            )}
          </span>
          <span className="tabular text-[1.0625rem]">{formatPeso(total)}</span>
        </p>
      )}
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
        <div className="mt-auto pt-3">
          {next.length > 0 && (
            // Side by side when the card has room; stacked in narrow board columns.
            <div className="@container border-t hairline pt-3">
              <div className="flex flex-col gap-2 @[17rem]:flex-row @[17rem]:items-center @[17rem]:justify-between @[17rem]:gap-3">
                <p className="min-w-0">
                  <span className="tabular block text-[1.0625rem] font-semibold leading-tight">
                    {formatPeso(total)}
                  </span>
                  {Number(order.delivery_fee) > 0 && (
                    <span className="block text-[0.75rem] text-warmgray">
                      incl. {formatPeso(order.delivery_fee)} delivery
                    </span>
                  )}
                </p>
                {next.map((st) => {
                  const needsPay =
                    st === "completed" && order.payment_status !== "paid";
                  return (
                    <button
                      key={st}
                      type="button"
                      className="btn btn-primary btn-sm w-full shrink-0 px-4 @[17rem]:w-auto"
                      disabled={pending || needsPay}
                      title={needsPay ? "Record the payment first" : undefined}
                      onClick={() => act(st)}
                    >
                      {ACTION_LABEL[st]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] font-medium">
            {canRecordPayments &&
              order.payment_status === "unpaid" &&
              order.status !== "cancelled" && (
                <button
                  type="button"
                  className="py-1 text-espresso underline-offset-4 hover:underline"
                  disabled={pending}
                  onClick={() => setMode("pay")}
                >
                  Record payment
                </button>
              )}
            {order.status === "ready" && order.order_type !== "dine_in" && (
              // Free: opens the staff phone's own messaging app with the text filled in. No SMS service is used.
              <a
                href={readyTextHref(order)}
                className="py-1 text-espresso underline-offset-4 hover:underline"
              >
                Text customer
              </a>
            )}
            {canCancel && (
              <button
                type="button"
                className="ml-auto py-1 text-danger underline-offset-4 hover:underline"
                onClick={() => setMode("reject")}
              >
                {order.status === "pending" ? "Reject" : "Cancel"}
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
