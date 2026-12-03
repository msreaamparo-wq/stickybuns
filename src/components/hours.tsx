import type { OpeningHour } from "@/lib/types";
import { formatHours, isOpenAt } from "@/lib/format";

export function HoursList({ hours }: { hours: OpeningHour[] }) {
  const todayName = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "long" }).format(new Date());
  return (
    <dl className="divide-y divide-beige border-y hairline">
      {hours.map((h) => {
        const today = h.day === todayName;
        return (
          <div key={h.day} className={`flex justify-between gap-6 py-2.5 text-[0.9375rem] ${today ? "font-semibold" : ""}`}>
            <dt>
              {h.day}
              {today && <span className="sr-only"> (today)</span>}
            </dt>
            <dd className={`tabular ${h.closed ? "text-warmgray" : ""}`}>{formatHours(h)}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function OpenNow({ hours }: { hours: OpeningHour[] }) {
  const open = isOpenAt(hours);
  return (
    <span className={`badge ${open ? "bg-[#e6efe3] text-success" : "bg-cream text-warmgray"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${open ? "bg-success" : "bg-warmgray"}`} aria-hidden="true" />
      {open ? "Open now" : "Closed now"}
    </span>
  );
}
