"use client";
import { useEffect, useState } from "react";

/**
 * The name of the place under a map pin ("Bato, Guindulman, Bohol"), from OpenStreetMap's
 * Nominatim service. Asked at most once a second and only after the map stops moving, as its
 * usage policy requires. Null while unknown; the order never depends on it.
 */
export function usePlaceName(pin: { lat: number; lng: number } | null) {
  const [name, setName] = useState<string | null>(null);
  const key = pin ? `${pin.lat.toFixed(4)},${pin.lng.toFixed(4)}` : "";
  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    const [lat, lng] = key.split(",");
    const t = setTimeout(() => {
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${lat}&lon=${lng}`,
        {
          signal: ctrl.signal,
          headers: { "Accept-Language": "en" },
        },
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          const a = j?.address ?? {};
          const parts = [
            a.village ?? a.hamlet ?? a.suburb ?? a.neighbourhood ?? a.quarter,
            a.town ?? a.city ?? a.municipality,
            a.state ?? a.province,
          ];
          setName(parts.filter(Boolean).join(", ") || null);
        })
        .catch(() => {});
    }, 1000);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [key]);
  return key ? name : null;
}
