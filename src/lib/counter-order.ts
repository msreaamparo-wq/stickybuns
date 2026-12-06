/** Shared helpers for orders the owner takes at the counter or by phone. Pure, so they are unit-tested. */

export type CounterLine = { key: string; productId: string; variantId: string | null; name: string; variantName: string | null; unitPrice: number; quantity: number };

export type CounterSource = "walk_in" | "phone";

export const SOURCE_LABEL: Record<CounterSource, string> = { walk_in: "Walk-in order", phone: "Phone order" };

/** Adds one of an item, or one more if it is already in the order. Quantities stop at 50, as in the database. */
export function addLine(lines: CounterLine[], item: Omit<CounterLine, "key" | "quantity">): CounterLine[] {
  const key = `${item.productId}:${item.variantId ?? ""}`;
  const found = lines.find((l) => l.key === key);
  if (found) return lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, l.quantity + 1) } : l));
  return [...lines, { ...item, key, quantity: 1 }];
}

/** Sets a line's quantity; 0 or less removes it. */
export function setQuantity(lines: CounterLine[], key: string, quantity: number): CounterLine[] {
  if (quantity <= 0) return lines.filter((l) => l.key !== key);
  return lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, Math.floor(quantity)) } : l));
}

/** A preview only: the database works out the real total from approved prices when the order is placed. */
export function estimate(lines: CounterLine[], serviceFee: number) {
  const subtotal = Math.round(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0) * 100) / 100;
  const fees = lines.length ? Math.max(0, serviceFee) : 0;
  return { subtotal, fees, total: Math.round((subtotal + fees) * 100) / 100, items: lines.reduce((n, l) => n + l.quantity, 0) };
}

/** The note saved on the order so staff and reports can tell where it came from. */
export function orderNote(source: CounterSource, note: string): string {
  const n = note.trim();
  return n ? `${SOURCE_LABEL[source]}. ${n}` : SOURCE_LABEL[source];
}
