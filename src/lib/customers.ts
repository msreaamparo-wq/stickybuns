/** Builds the owner's customer list from orders, grouping guests by phone number. Pure, so it is unit-tested. */

export type CustomerOrderRow = {
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  total: number | string | null;
  payment_status: string | null;
  status: string | null;
  created_at: string;
};

export type CustomerSummary = {
  /** Normalised phone, or "account:<id>" / "unknown" when there is no usable number. */
  key: string;
  name: string;
  /** Other names used with the same number, newest first. */
  otherNames: string[];
  phone: string | null;
  hasAccount: boolean;
  orders: number;
  /** Paid orders only; refunded and unpaid orders are not counted as spent. */
  spent: number;
  lastVisit: string;
  firstVisit: string;
};

/**
 * Philippine mobile numbers arrive as 0917…, 917…, 63917… or +63917…; all become 0917….
 * Anything else keeps its digits. Returns null when fewer than 7 digits remain.
 */
export function normalisePhone(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (digits.length === 12 && digits.startsWith("639")) return `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith("9")) return `0${digits}`;
  return digits;
}

/** 09171234567 → 0917 123 4567 for reading; other numbers are shown as stored. */
export function displayPhone(p: string | null): string {
  if (!p) return "—";
  return /^09\d{9}$/.test(p) ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}` : p;
}

function cleanName(n: string | null | undefined): string {
  return (n ?? "").trim().replace(/\s+/g, " ");
}

export function summariseCustomers(rows: CustomerOrderRow[]): CustomerSummary[] {
  const groups = new Map<string, CustomerOrderRow[]>();
  for (const r of rows) {
    const phone = normalisePhone(r.customer_phone);
    const key = phone ?? (r.customer_id ? `account:${r.customer_id}` : "unknown");
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }
  const out: CustomerSummary[] = [];
  for (const [key, list] of groups) {
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const names: string[] = [];
    for (const r of list) {
      const n = cleanName(r.customer_name);
      if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n);
    }
    const spent = list
      .filter((r) => r.payment_status === "paid" && r.status !== "cancelled")
      .reduce((s, r) => s + (Number(r.total) || 0), 0);
    out.push({
      key,
      name: names[0] ?? (key === "unknown" ? "No name or number" : "No name given"),
      otherNames: names.slice(1),
      phone: key.startsWith("account:") || key === "unknown" ? null : key,
      hasAccount: list.some((r) => r.customer_id),
      orders: list.length,
      spent: Math.round(spent * 100) / 100,
      lastVisit: list[0].created_at,
      firstVisit: list[list.length - 1].created_at,
    });
  }
  return out.sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
}

export type CustomerSort = "recent" | "orders" | "spent";

export function filterCustomers(list: CustomerSummary[], q: string, sort: CustomerSort): CustomerSummary[] {
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const local = digits.startsWith("63") ? `0${digits.slice(2)}` : digits;
  const hit = needle
    ? list.filter((c) =>
        [c.name, ...c.otherNames].some((n) => n.toLowerCase().includes(needle)) ||
        (digits.length >= 3 && !!c.phone && (c.phone.includes(digits) || c.phone.includes(local))),
      )
    : list;
  const sorted = [...hit];
  if (sort === "orders") sorted.sort((a, b) => b.orders - a.orders || b.lastVisit.localeCompare(a.lastVisit));
  if (sort === "spent") sorted.sort((a, b) => b.spent - a.spent || b.lastVisit.localeCompare(a.lastVisit));
  return sorted;
}
