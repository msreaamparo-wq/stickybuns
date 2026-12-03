import type { OpeningHour } from "./types";

// Manila has no daylight saving time, so a fixed +08:00 offset is exact.
const OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" });
const CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });

export type PickupSlot = { iso: string; time: string };
export type PickupDay = { label: string; slots: PickupSlot[] };

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

/**
 * Pickup times customers can choose: every 30 minutes while the café is open, at least
 * `leadMinutes` from now and no later than 15 minutes before closing. The database checks
 * the same rules again (sb_place_order), so this list is only a convenience.
 */
export function pickupSlots(hours: OpeningHour[], now: Date = new Date(), { days = 3, leadMinutes = 30, stepMinutes = 30 } = {}) {
  const result: PickupDay[] = [];
  const earliest = now.getTime() + leadMinutes * 60_000;
  // Midnight today in Manila, as a UTC timestamp.
  const manilaNow = new Date(now.getTime() + OFFSET_MS);
  const todayStart = Date.UTC(manilaNow.getUTCFullYear(), manilaNow.getUTCMonth(), manilaNow.getUTCDate()) - OFFSET_MS;

  for (let d = 0; d < 7 && result.length < days; d++) {
    const dayStart = todayStart + d * 86_400_000;
    const dayName = DAY_NAMES[new Date(dayStart + OFFSET_MS).getUTCDay()];
    const h = hours.find((x) => x.day === dayName);
    if (!h || h.closed || !h.open || !h.close) continue;
    const open = toMinutes(h.open);
    const last = toMinutes(h.close) - 15;
    const slots: PickupSlot[] = [];
    for (let m = Math.ceil(open / stepMinutes) * stepMinutes; m <= last; m += stepMinutes) {
      const at = dayStart + m * 60_000;
      if (at < earliest) continue;
      slots.push({ iso: new Date(at).toISOString(), time: CLOCK.format(at) });
    }
    if (slots.length === 0) continue;
    const label = d === 0 ? "Today" : d === 1 ? "Tomorrow" : SHORT.format(dayStart);
    result.push({ label, slots });
  }
  return result;
}

/** "Today, 2:30 PM" style label for a stored pickup time. */
export function formatPickupTime(iso: string, now: Date = new Date()) {
  const at = new Date(iso).getTime();
  const dayIndex = (t: number) => Math.floor((t + OFFSET_MS) / 86_400_000);
  const diff = dayIndex(at) - dayIndex(now.getTime());
  const day = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : SHORT.format(at);
  return `${day}, ${CLOCK.format(at)}`;
}
