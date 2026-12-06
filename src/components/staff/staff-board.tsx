"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { playChime, useLiveOrders } from "@/lib/use-live-orders";
import { TIME_ZONE } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { OrderSummaryCard } from "./order-summary";
import { LiveIndicator } from "./live-indicator";
import { STATUS_TONE } from "@/lib/status-tone";
import {
  BellIcon,
  CheckCircleIcon,
  FlameIcon,
  HourglassIcon,
  SumIcon,
} from "../nav-icons";

const ALL: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];
const ACTIVE: OrderStatus[] = ["pending", "confirmed", "preparing", "ready"];

const manilaDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);

/** Overview counters for today plus the orders waiting to be accepted. */
export function StaffOverview({
  canRecordPayments,
}: {
  canRecordPayments: boolean;
}) {
  const { orders, loading, error, connected, reload, newIds, acknowledge } =
    useLiveOrders({ statuses: ALL, sinceHours: 30 });
  const today = manilaDay(new Date());
  const todays = orders.filter(
    (o) => manilaDay(new Date(o.created_at)) === today,
  );
  const count = (s: OrderStatus) => todays.filter((o) => o.status === s).length;
  const waiting = orders.filter((o) => o.status === "pending");
  useNewOrderAlert(
    newIds.filter((id) => waiting.some((o) => o.id === id)).length,
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void reload()}
        >
          Refresh
        </button>
      </div>
      {error && <LoadError message={error} onRetry={() => void reload()} />}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {[
          {
            key: "pending",
            label: "Waiting",
            value: waiting.length,
            Icon: HourglassIcon,
            tone: STATUS_TONE.pending.strip,
          },
          {
            key: "confirmed",
            label: "Confirmed",
            value: count("confirmed"),
            Icon: CheckCircleIcon,
            tone: STATUS_TONE.confirmed.strip,
          },
          {
            key: "preparing",
            label: "Preparing",
            value: count("preparing"),
            Icon: FlameIcon,
            tone: STATUS_TONE.preparing.strip,
          },
          {
            key: "ready",
            label: "Ready",
            value: count("ready"),
            Icon: BellIcon,
            tone: STATUS_TONE.ready.strip,
          },
          {
            key: "today",
            label: "Orders today",
            value: todays.length,
            Icon: SumIcon,
            tone: STATUS_TONE.completed.strip,
          },
        ].map(({ key, label, value, Icon, tone }) => {
          const alert = key === "pending" && value > 0 && !loading;
          return (
            <div
              key={key}
              className={`rounded-[var(--radius-sm)] border border-t-4 p-4 ${alert ? "text-white" : "border-[#e6d6bd] bg-[#fffdf9]"}`}
              style={
                alert
                  ? { background: "#9a5b22", borderColor: "#9a5b22" }
                  : { borderTopColor: tone }
              }
            >
              <dt
                className={`flex items-center gap-2 text-[0.875rem] ${alert ? "text-white" : "text-warmgray"}`}
              >
                <Icon size={16} /> {label}
              </dt>
              <dd className="tabular mt-1 text-3xl font-semibold">
                {loading ? "–" : value}
              </dd>
            </div>
          );
        })}
      </dl>

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-[1.75rem] leading-tight">Waiting to be accepted</h2>
        <Link href="/staff/orders" className="btn btn-quiet">
          All active orders
        </Link>
      </div>
      {loading ? (
        <div className="mt-4">
          <BoardSkeleton />
        </div>
      ) : waiting.length === 0 ? (
        <p className="mt-4 rounded-sm border border-dashed border-beige p-8 text-center text-warmgray">
          No new orders right now. New orders appear here on their own.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {waiting.map((o) => (
            <div key={o.id} onPointerDown={() => acknowledge(o.id)}>
              <OrderSummaryCard
                order={o}
                canRecordPayments={canRecordPayments}
                highlight={newIds.includes(o.id)}
                onDone={() => void reload()}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Active orders as a board: status columns side by side, or tabs on phones. */
export function StaffOrders({
  canRecordPayments,
}: {
  canRecordPayments: boolean;
}) {
  const { orders, loading, error, connected, reload, newIds, acknowledge } =
    useLiveOrders({ statuses: ACTIVE });
  useNewOrderAlert(newIds.length);
  const [tab, setTab] = useState<OrderStatus | null>(null);
  const byStatus = (s: OrderStatus) => orders.filter((o) => o.status === s);
  // Phones show one column at a time: the chosen tab, else the first one with orders.
  const shown = tab ?? ACTIVE.find((s) => byStatus(s).length > 0) ?? "pending";

  const column = (s: OrderStatus) => {
    const list = byStatus(s);
    return (
      <div className="flex flex-col gap-3 rounded-[18px] bg-[#f5ede0] p-3">
        {list.length === 0 ? (
          <p className="rounded-[var(--radius-xs)] border border-dashed border-beige px-3 py-6 text-center text-[0.875rem] text-warmgray">
            None right now
          </p>
        ) : (
          list.map((o) => (
            <div key={o.id} onPointerDown={() => acknowledge(o.id)}>
              <OrderSummaryCard
                order={o}
                canRecordPayments={canRecordPayments}
                highlight={newIds.includes(o.id)}
                onDone={() => void reload()}
              />
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void reload()}
        >
          Refresh
        </button>
      </div>
      {error && <LoadError message={error} onRetry={() => void reload()} />}
      {loading ? (
        <BoardSkeleton />
      ) : (
        <>
          {/* Phones: tabs with counts, one column below */}
          <div className="md:hidden">
            <div
              role="tablist"
              aria-label="Order status"
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
            >
              {ACTIVE.map((s) => {
                const on = shown === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setTab(s)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[0.875rem] font-medium ${
                      on
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-beige bg-[#fffdf9] text-espresso"
                    }`}
                  >
                    {STATUS_TONE[s].label}
                    <span
                      className="tabular rounded-full px-2 text-[0.75rem] leading-5 font-semibold"
                      style={{
                        background: STATUS_TONE[s].strip,
                        color: STATUS_TONE[s].ink,
                      }}
                    >
                      {byStatus(s).length}
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              role="tabpanel"
              aria-label={STATUS_TONE[shown].label}
              className="mt-3"
            >
              {column(shown)}
            </div>
          </div>

          {/* Tablets and computers: the four columns side by side */}
          <div className="hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-4">
            {ACTIVE.map((s) => (
              <section
                key={s}
                aria-labelledby={`st-${s}`}
                className="flex min-w-0 flex-col gap-2"
              >
                <h2
                  id={`st-${s}`}
                  className="flex items-center justify-between px-1 text-[0.9375rem] font-semibold"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  {STATUS_TONE[s].label}
                  <span
                    className="tabular rounded-full px-2 text-[0.75rem] leading-5 font-semibold"
                    style={{
                      background: STATUS_TONE[s].strip,
                      color: STATUS_TONE[s].ink,
                    }}
                  >
                    {byStatus(s).length}
                  </span>
                </h2>
                {column(s)}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xs bg-[#f9e6e1] px-4 py-3 text-danger"
    >
      <p>{message} The board keeps trying every 30 seconds.</p>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={onRetry}
      >
        Try again now
      </button>
    </div>
  );
}

/** Placeholder cards while the first load runs, so the layout doesn't jump. */
function BoardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading orders"
      className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3"
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="panel h-56 animate-pulse bg-cream/50 motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

/** Chime and tab-title count when new orders arrive. */
export function useNewOrderAlert(newCount: number) {
  const prev = useRef(0);
  useEffect(() => {
    if (newCount > prev.current) playChime();
    prev.current = newCount;
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = newCount > 0 ? `(${newCount}) ${base}` : base;
  }, [newCount]);
}
