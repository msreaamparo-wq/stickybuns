"use client";
import { useSyncExternalStore } from "react";
import { formatHours, isOpenAt, TIME_ZONE } from "@/lib/format";
import type { OpeningHour } from "@/lib/types";

// A minute-by-minute clock. On the server (and during hydration) there is no time yet, so a
// cached page never shows a stale "Open now".
const subscribe = (tick: () => void) => {
  const t = setInterval(tick, 30_000);
  return () => clearInterval(t);
};
const minute = () => Math.floor(Date.now() / 60_000);
const noTime = () => null;

/** "Open now · Today 8:00 AM – 6:00 PM", worked out in the visitor's browser in Manila time. */
export function OpenStatus({ hours, className = "", dotClass = "bg-cream/60" }: { hours: OpeningHour[]; className?: string; dotClass?: string }) {
  const now = useSyncExternalStore(subscribe, minute, noTime);
  if (hours.length === 0) return null;
  if (now === null) return <span className={`inline-block min-h-[1.5em] ${className}`} aria-hidden="true" />;
  const at = new Date(now * 60_000);
  const todayName = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long" }).format(at);
  const today = hours.find((h) => h.day === todayName);
  const open = isOpenAt(hours, at);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className={`h-2 w-2 rounded-full ${open ? "bg-[#8fd19e]" : dotClass}`} aria-hidden="true" />
      <span>{open ? "Open now" : "Closed now"}</span>
      <span className="tabular opacity-80">Today {today ? formatHours(today) : "closed"}</span>
    </span>
  );
}
