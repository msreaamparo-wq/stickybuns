"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { updateOrderStatus } from "@/app/actions/staff";
import {
  formatElapsed,
  formatPeso,
  NEXT_STATUS,
  ORDER_TYPE_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import type { LiveOrder } from "@/lib/use-live-orders";
import type { OrderStatus } from "@/lib/types";
import { STATUS_TONE } from "@/lib/status-tone";
import { CloseIcon } from "../icons";
import { StaffOrderCard } from "./order-card";

const SHORT_ACTION: Partial<Record<OrderStatus, string>> = {
  confirmed: "Accept",
  preparing: "Start",
  ready: "Ready",
  completed: "Complete",
};

const minutesSince = (iso: string) =>
  (Date.now() - new Date(iso).getTime()) / 60000;

/** "3 items · Spanish Latte, Croissants" */
function itemsSummary(order: LiveOrder) {
  const count = order.items.reduce((n, it) => n + it.quantity, 0);
  const names = [
    ...new Set(order.items.map((it) => it.product_name_snapshot)),
  ].join(", ");
  return `${count} item${count === 1 ? "" : "s"} · ${names}`;
}

/**
 * A same-size box for the order board: number, time, type and payment, name, a one-line item
 * summary, the total and the next step. Tapping the box opens every detail in a side panel.
 */
export function OrderSummaryCard({
  order,
  canRecordPayments,
  highlight = false,
  onDone,
}: {
  order: LiveOrder;
  canRecordPayments: boolean;
  highlight?: boolean;
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const next = NEXT_STATUS[order.status].find((s) => s !== "cancelled");
  // Completing needs the payment first; that happens in the details panel.
  const needsDetails = next === "completed" && order.payment_status !== "paid";
  const late = order.status !== "ready" && minutesSince(order.created_at) >= 30;
  const opener = useRef<HTMLButtonElement>(null);

  function act() {
    if (!next) return;
    if (needsDetails) return setOpen(true);
    setError(null);
    start(async () => {
      const res = await updateOrderStatus({
        orderId: order.id,
        status: next as Exclude<OrderStatus, "pending">,
      });
      if (!res.ok) setError(res.error);
      else onDone?.();
    });
  }

  return (
    <>
      <article
        aria-label={`Order ${order.order_number}`}
        className={`relative flex h-[10.75rem] flex-col overflow-hidden rounded-[var(--radius-sm)] border border-[#e6d6bd] bg-[#fffdf9] transition-shadow duration-200 hover:shadow-[0_10px_30px_-18px_rgb(34_20_13/0.35)] ${
          highlight ? "ring-2 ring-caramel ring-offset-2 ring-offset-[#f3ebdf]" : ""
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[5px]"
          style={{ background: STATUS_TONE[order.status].strip }}
        />
        <button
          ref={opener}
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-0 flex-1 flex-col px-4 pt-3 pl-5 text-left"
          aria-label={`Open order ${order.order_number}`}
        >
          <span className="flex w-full items-baseline justify-between gap-2">
            <span className="tabular text-[1.0625rem] font-semibold">
              #{order.order_number.slice(-5)}
            </span>
            <span
              className={`tabular shrink-0 text-[0.8125rem] ${late ? "font-semibold text-danger" : "text-warmgray"}`}
            >
              {formatElapsed(order.created_at)}
            </span>
          </span>
          <span className="text-[0.8125rem] text-warmgray">
            {ORDER_TYPE_LABEL[order.order_type]} ·{" "}
            <span
              className={`font-semibold ${order.payment_status === "paid" ? "text-success" : "text-warning"}`}
            >
              {PAYMENT_STATUS_LABEL[order.payment_status]}
            </span>
          </span>
          <span className="mt-1.5 w-full truncate text-[0.9375rem] font-semibold">
            {order.customer_name}
          </span>
          <span className="w-full truncate text-[0.8125rem] text-warmgray">
            {itemsSummary(order)}
          </span>
        </button>
        <div className="flex items-center justify-between gap-2 px-4 pb-3 pl-5">
          <span className="tabular text-[1.0625rem] font-semibold">
            {formatPeso(order.total)}
          </span>
          {next && (
            <button
              type="button"
              disabled={pending}
              onClick={act}
              className="btn btn-primary btn-sm px-4"
            >
              {needsDetails ? "Pay & complete" : SHORT_ACTION[next]}
            </button>
          )}
        </div>
        {error && (
          <p
            role="alert"
            className="absolute inset-x-0 bottom-0 bg-[#f8e8e5] px-4 py-1.5 text-[0.8125rem] text-danger"
          >
            {error}
          </p>
        )}
      </article>

      {open && (
        <OrderDetailsPanel
          order={order}
          canRecordPayments={canRecordPayments}
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => opener.current?.focus());
          }}
          onDone={onDone}
        />
      )}
    </>
  );
}

/** Every detail of one order, in a panel from the right (full screen on phones). */
function OrderDetailsPanel({
  order,
  canRecordPayments,
  onClose,
  onDone,
}: {
  order: LiveOrder;
  canRecordPayments: boolean;
  onClose: () => void;
  onDone?: () => void;
}) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeBtn.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70]">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-chocolate/30"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.order_number} details`}
        className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-ivory shadow-[-20px_0_40px_-20px_rgb(34_20_13/0.35)] sm:max-w-[440px]"
      >
        <div className="flex items-center justify-between border-b hairline px-5 py-3">
          <p className="text-[0.9375rem] font-semibold">Order details</p>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream"
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="p-4">
          <StaffOrderCard
            order={order}
            canRecordPayments={canRecordPayments}
            // The board reloads; when the order moves to another column the panel follows it,
            // and when it leaves the board (completed, cancelled) the panel closes with it.
            onDone={onDone}
          />
        </div>
      </div>
    </div>
  );
}
