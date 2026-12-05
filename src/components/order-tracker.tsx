"use client";
import Link from "next/link";
import { FulfillmentDetails } from "./fulfillment";
import { useCallback, useEffect, useState } from "react";
import { trackOrder } from "@/app/actions/public";
import {
  formatDateTime,
  formatPeso,
  formatTime,
  ORDER_FLOW,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/format";
import {
  getLatestRecentOrder,
  getRecentOrders,
  trackingPath,
  type RecentOrder,
} from "@/lib/recent-orders";
import type { TrackedOrder } from "@/lib/types";
import { CheckIcon, RefreshIcon } from "./icons";
import { OrderStatusBadge, PaymentBadge } from "./status-badges";

function readToken(): string | null {
  const m = window.location.hash.match(/t=([0-9a-f]{36})/);
  return m ? m[1] : null;
}

export function OrderTracker({
  initialOrder,
  placed,
}: {
  initialOrder?: string;
  placed: boolean;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrder ?? "");
  const [token, setToken] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const [copied, setCopied] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const load = useCallback(
    async (num: string, tok: string | null, quiet = false) => {
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      const res = await trackOrder(num, tok);
      if (!quiet) setLoading(false);
      if (res.ok) {
        setOrder(res.data as TrackedOrder);
        setCheckedAt(new Date());
      } else if (!quiet) {
        setOrder(null);
        setError(res.error);
      }
    },
    [],
  );

  useEffect(() => {
    // Read the token from the URL fragment, or from this browser's saved orders.
    // With no order in the link, open this browser's latest order so a refresh or the
    // "Track order" link never lands on an empty page.
    const saved = getRecentOrders();
    const latest = initialOrder ? null : getLatestRecentOrder(24);
    const num = initialOrder ?? latest?.orderNumber;
    const fromHash = readToken();
    const fromSaved = saved.find((o) => o.orderNumber === num)?.token ?? null;
    const t = fromHash ?? fromSaved;
    /* eslint-disable react-hooks/set-state-in-effect -- syncing with browser-only state (URL hash, localStorage) */
    setRecent(saved);
    setToken(t);
    if (latest) {
      setOrderNumber(latest.orderNumber);
      window.history.replaceState(
        null,
        "",
        trackingPath(latest.orderNumber, latest.token),
      );
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    if (num) void load(num, t);
  }, [initialOrder, load]);

  // Gentle polling while the order is still in progress.
  useEffect(() => {
    if (!order || order.status === "completed" || order.status === "cancelled")
      return;
    const id = setInterval(
      () => void load(order.order_number, token, true),
      20000,
    );
    return () => clearInterval(id);
  }, [order, token, load]);

  function lookup(e: React.FormEvent) {
    e.preventDefault();
    const num = orderNumber.trim().toUpperCase();
    const saved =
      getRecentOrders().find((o) => o.orderNumber === num)?.token ?? token;
    window.history.replaceState(
      null,
      "",
      trackingPath(num, saved ?? undefined),
    );
    setToken(saved ?? null);
    void load(num, saved ?? null);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        window.location.href.replace("&placed=1", ""),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const stepIndex = order ? ORDER_FLOW.indexOf(order.status) : -1;

  return (
    <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
      <div>
        {placed && order && (
          <div
            role="status"
            className="mb-10 rounded-sm border border-success/30 bg-[#e6efe3] p-6"
          >
            <p className="flex items-center gap-2 text-lg font-semibold text-success">
              <CheckIcon size={20} /> Order placed
            </p>
            <p className="mt-2">
              Your order number is{" "}
              <strong className="tabular">{order.order_number}</strong>. Keep
              this page, or copy its link, to check your order later. Only this
              link shows your order.
            </p>
            <button
              type="button"
              onClick={copyLink}
              className="btn btn-secondary btn-sm mt-4"
            >
              {copied ? "Link copied" : "Copy tracking link"}
            </button>
          </div>
        )}

        {loading && (
          <p className="text-warmgray" role="status">
            Looking up your order…
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xs border border-danger/30 bg-[#f8e8e5] px-4 py-3 text-danger"
          >
            {error}
          </p>
        )}

        {order && (
          <article aria-labelledby="order-heading">
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="order-heading"
                className="tabular text-[2rem] leading-tight"
              >
                {order.order_number}
              </h2>
              <OrderStatusBadge status={order.status} />
              <PaymentBadge status={order.payment_status} />
            </div>
            <p className="mt-2 text-warmgray">
              Placed {formatDateTime(order.created_at)} ·{" "}
              {ORDER_TYPE_LABEL[order.order_type]}
              {order.table_number && `, table ${order.table_number}`}
            </p>
            {order.order_type !== "dine_in" && (
              <FulfillmentDetails order={order} className="mt-1" />
            )}

            {order.status === "cancelled" ? (
              <p className="mt-8 rounded-sm border border-danger/30 bg-[#f8e8e5] p-5 text-danger">
                This order was cancelled
                {order.cancel_reason ? `: ${order.cancel_reason}` : "."} Call
                the café if you have questions.
              </p>
            ) : (
              <ol
                className="mt-8 grid grid-cols-5 gap-2"
                aria-label="Order progress"
              >
                {ORDER_FLOW.map((s, i) => {
                  const done = i <= stepIndex;
                  const at = order.history.find((h) => h.status === s)?.at;
                  return (
                    <li
                      key={s}
                      className="min-w-0"
                      aria-current={i === stepIndex ? "step" : undefined}
                    >
                      <div
                        className={`h-1 rounded-full ${done ? "bg-espresso" : "bg-beige"}`}
                      />
                      <p
                        className={`mt-2 text-[0.8125rem] sm:text-[0.9375rem] ${done ? "font-semibold" : "text-warmgray"}`}
                      >
                        {ORDER_STATUS_LABEL[s]}
                      </p>
                      {at && (
                        <p className="tabular hidden text-[0.75rem] text-warmgray sm:block">
                          {formatTime(at)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            {order.status === "ready" && (
              <p className="mt-6 display text-2xl text-success">
                {order.order_type === "dine_in"
                  ? "Your order is on its way to your table."
                  : order.order_type === "delivery"
                    ? "Your order is ready and will be on its way soon."
                    : "Your order is ready at the counter."}
              </p>
            )}

            <h3 className="mt-10 font-semibold">Items</h3>
            <ul className="mt-3 divide-y divide-beige border-y hairline">
              {order.items.map((it, i) => (
                <li
                  key={i}
                  className="flex justify-between gap-4 py-3 text-[0.9375rem]"
                >
                  <span>
                    <span className="tabular">{it.quantity}×</span> {it.name}
                    {it.variant && (
                      <span className="text-warmgray"> · {it.variant}</span>
                    )}
                    {it.instructions && (
                      <span className="block text-[0.8125rem] text-warmgray">
                        “{it.instructions}”
                      </span>
                    )}
                  </span>
                  <span className="tabular">{formatPeso(it.subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 text-[0.9375rem]">
              {Number(order.delivery_fee) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-warmgray">Delivery fee</dt>
                  <dd className="tabular">{formatPeso(order.delivery_fee)}</dd>
                </div>
              )}
              {Number(order.fees) - Number(order.delivery_fee ?? 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-warmgray">Service fee</dt>
                  <dd className="tabular">
                    {formatPeso(
                      Number(order.fees) - Number(order.delivery_fee ?? 0),
                    )}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-lg font-semibold">
                <dt>Total</dt>
                <dd className="tabular">{formatPeso(order.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-warmgray">Payment</dt>
                <dd>
                  {PAYMENT_METHOD_LABEL[order.payment_method]} ·{" "}
                  {PAYMENT_STATUS_LABEL[order.payment_status]}
                </dd>
              </div>
            </dl>
            {order.special_instructions && (
              <p className="mt-4 text-[0.9375rem] text-warmgray">
                Note: {order.special_instructions}
              </p>
            )}
            <p className="mt-6 flex items-center gap-2 text-[0.8125rem] text-warmgray">
              <RefreshIcon size={14} /> Updates automatically
              {checkedAt && ` · checked ${formatTime(checkedAt.toISOString())}`}
            </p>
          </article>
        )}
      </div>

      <aside className="space-y-8">
        <form onSubmit={lookup} className="panel p-6">
          <h2 className="text-2xl">Find an order</h2>
          <label htmlFor="order-number" className="field-label mt-4">
            Order number
          </label>
          <input
            id="order-number"
            className="input tabular uppercase"
            placeholder="SB-261203-A1B2C"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            required
          />
          <p className="field-hint">
            Works on the device you ordered from, or when you&apos;re signed in.
          </p>
          <button type="submit" className="btn btn-primary mt-4 w-full">
            Track order
          </button>
        </form>
        {recent.length > 0 && (
          <div>
            <h2
              className="font-semibold"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Orders from this device
            </h2>
            <ul className="mt-3 divide-y divide-beige border-y hairline text-[0.9375rem]">
              {recent.map((r) => (
                <li key={r.orderNumber}>
                  <Link
                    href={trackingPath(r.orderNumber, r.token)}
                    onClick={() => {
                      setOrderNumber(r.orderNumber);
                      setToken(r.token);
                      void load(r.orderNumber, r.token);
                    }}
                    className="flex justify-between gap-3 py-3 transition-colors duration-200 hover:text-caramel"
                  >
                    <span className="tabular">{r.orderNumber}</span>
                    <span className="tabular text-warmgray">
                      {formatPeso(r.total)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
