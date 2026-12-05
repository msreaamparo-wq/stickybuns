import type {
  OpeningHour,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from "./types";

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

export function formatPeso(value: number | string | null | undefined) {
  const n = typeof value === "string" ? Number(value) : value;
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return peso.format(n);
}

export const TIME_ZONE = "Asia/Manila";

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

/** "08:00" -> "8:00 AM" */
export function formatClock(hhmm?: string) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m ?? 0).padStart(2, "0")} ${suffix}`;
}

export function formatHours(h: OpeningHour) {
  if (h.closed || !h.open || !h.close) return "Closed";
  return `${formatClock(h.open)} – ${formatClock(h.close)}`;
}

/** Whether the café is open at a given moment, in Manila time. */
export function isOpenAt(hours: OpeningHour[], at: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const day = parts.find((p) => p.type === "weekday")?.value;
  const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
  const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
  const today = hours.find((h) => h.day === day);
  if (!today || today.closed || !today.open || !today.close) return false;
  const now = `${hh}:${mm}`;
  return now >= today.open && now < today.close;
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  pickup: "Pickup",
  dine_in: "Dine-in",
  delivery: "Delivery",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
};

export const ORDER_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
];

/** Next allowed statuses, mirroring sb_update_order_status in the database. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

export function directionsUrl() {
  return "https://www.google.com/maps/dir/?api=1&destination=Stickybuns+Cafe+Guindulman";
}

export function mapsSearchUrl() {
  return "https://www.google.com/maps/search/?api=1&query=Stickybuns+Cafe+Guindulman";
}

/** Postgres error messages come back as plain sentences from our RPC functions. */
export function friendlyError(message: string | undefined | null) {
  if (!message) return "Something went wrong. Try again.";
  if (/JWT|session/i.test(message))
    return "Your session expired. Sign in again.";
  if (/violates row-level security|permission denied/i.test(message))
    return "You don't have access to do that.";
  if (/duplicate key/i.test(message)) return "That already exists.";
  return message.replace(/^.*?ERROR:\s*/, "");
}

export function instagramHandle(url: string) {
  const m = url.match(/instagram\.com\/([^/?#]+)/i);
  return m ? `@${m[1]}` : "Instagram";
}

const SHORT_DAY: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

/**
 * Groups consecutive days with the same hours, e.g. "Tue–Sun · 8:00 AM – 6:00 PM" and "Mon · Closed".
 * Used where a full seven-line list would repeat what the Visit us section already shows.
 */
export function summarizeHours(hours: OpeningHour[]) {
  const groups: { days: string[]; label: string }[] = [];
  for (const h of hours) {
    const label = formatHours(h);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.days.push(h.day);
    else groups.push({ days: [h.day], label });
  }
  return groups.map((g) => ({
    days:
      g.days.length > 2
        ? `${SHORT_DAY[g.days[0]]}–${SHORT_DAY[g.days[g.days.length - 1]]}`
        : g.days.map((d) => SHORT_DAY[d] ?? d).join(", "),
    hours: g.label,
  }));
}

/** Time since an order came in, short enough to read at a glance: "just now", "21 min", "1 h 52 min". */
export function formatElapsed(iso: string, now: number = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}
