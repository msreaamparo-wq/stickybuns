/** Delivery by distance. The database applies the same rule (sb_delivery_quote) and charges its own result. */
export type DeliveryRule = {
  cafe: { lat: number; lng: number } | null;
  baseFee: number;
  baseKm: number;
  perKm: number;
  maxKm: number;
};

/** Straight-line distance in kilometres (haversine), as the database works it out. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

export type DeliveryQuote = { ok: true; km: number | null; fee: number } | { ok: false; km: number; reason: string };

export function quoteDelivery(rule: DeliveryRule, pin: { lat: number; lng: number }): DeliveryQuote {
  if (!rule.cafe) return { ok: true, km: null, fee: rule.baseFee };
  const km = distanceKm(rule.cafe, pin);
  if (km > rule.maxKm) return { ok: false, km, reason: `Sorry, we deliver up to ${rule.maxKm} km from the café` };
  return { ok: true, km, fee: rule.baseFee + rule.perKm * Math.ceil(Math.max(0, km - rule.baseKm)) };
}
