"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { playChime, useLiveOrders } from "@/lib/use-live-orders";
import { ORDER_STATUS_LABEL, TIME_ZONE } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { StaffOrderCard } from "./order-card";
import { LiveIndicator } from "./live-indicator";

const ALL: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
const ACTIVE: OrderStatus[] = ["pending", "confirmed", "preparing", "ready"];

const manilaDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(d);

/** Overview counters for today plus the orders waiting to be accepted. */
export function StaffOverview({ canRecordPayments }: { canRecordPayments: boolean }) {
  const { orders, loading, error, connected, reload, newIds, acknowledge } = useLiveOrders({ statuses: ALL, sinceHours: 30 });
  const today = manilaDay(new Date());
  const todays = orders.filter((o) => manilaDay(new Date(o.created_at)) === today);
  const count = (s: OrderStatus) => todays.filter((o) => o.status === s).length;
  const waiting = orders.filter((o) => o.status === "pending");
  useNewOrderAlert(newIds.filter((id) => waiting.some((o) => o.id === id)).length);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void reload()}>
          Refresh
        </button>
      </div>
      {error && <LoadError message={error} onRetry={() => void reload()} />}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[{ key: "new", label: "New today", value: todays.length }, ...ALL.slice(0, 5).map((s) => ({ key: s, label: ORDER_STATUS_LABEL[s], value: count(s) }))].map((c) => (
          <div key={c.key} className="panel p-4">
            <dt className="text-[0.875rem] text-warmgray">{c.label}</dt>
            <dd className="tabular mt-1 text-3xl font-semibold">{loading ? "–" : c.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-[1.75rem] leading-tight">Waiting to be accepted</h2>
        <Link href="/staff/orders" className="btn btn-quiet">
          All active orders
        </Link>
      </div>
      {loading ? (
        <div className="mt-4"><BoardSkeleton /></div>
      ) : waiting.length === 0 ? (
        <p className="mt-4 rounded-sm border border-dashed border-beige p-8 text-center text-warmgray">
          No new orders right now. New orders appear here on their own.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {waiting.map((o) => (
            <div key={o.id} onPointerDown={() => acknowledge(o.id)}>
              <StaffOrderCard order={o} canRecordPayments={canRecordPayments} highlight={newIds.includes(o.id)} onDone={() => void reload()} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Active orders grouped by status. */
export function StaffOrders({ canRecordPayments }: { canRecordPayments: boolean }) {
  const { orders, loading, error, connected, reload, newIds, acknowledge } = useLiveOrders({ statuses: ACTIVE });
  useNewOrderAlert(newIds.length);
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <LiveIndicator connected={connected} />
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void reload()}>
          Refresh
        </button>
      </div>
      {error && <LoadError message={error} onRetry={() => void reload()} />}
      {loading ? (
        <BoardSkeleton />
      ) : orders.length === 0 ? (
        <p className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">No active orders. New orders appear here on their own.</p>
      ) : (
        <div className="space-y-10">
          {ACTIVE.map((s) => {
            const list = orders.filter((o) => o.status === s);
            if (!list.length) return null;
            return (
              <section key={s} aria-labelledby={`st-${s}`} className={s === "pending" ? "rounded-sm bg-[#f8efdc] p-4 sm:p-5" : ""}>
                <h2 id={`st-${s}`} className="text-[1.5rem]">
                  {s === "pending" ? "Waiting to be accepted" : ORDER_STATUS_LABEL[s]}{" "}
                  <span className="tabular text-warmgray">({list.length})</span>
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {list.map((o) => (
                    <div key={o.id} onPointerDown={() => acknowledge(o.id)}>
                      <StaffOrderCard order={o} canRecordPayments={canRecordPayments} highlight={newIds.includes(o.id)} onDone={() => void reload()} />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xs bg-[#f9e6e1] px-4 py-3 text-danger">
      <p>{message} The board keeps trying every 30 seconds.</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>Try again now</button>
    </div>
  );
}

/** Placeholder cards while the first load runs, so the layout doesn't jump. */
function BoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading orders" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="panel h-56 animate-pulse bg-cream/50 motion-reduce:animate-none" />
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
