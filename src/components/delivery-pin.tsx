"use client";
import { useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Pin = { lat: number; lng: number };

// Leaflet is loaded from a CDN only when a customer opens the map, so the menu stays light.
const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
let loading: Promise<any> | null = null;
function loadLeaflet(): Promise<any> {
  const w = window as any;
  if (w.L) return Promise.resolve(w.L);
  loading ??= new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${LEAFLET}.css`;
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = `${LEAFLET}.js`;
    s.onload = () => resolve(w.L);
    s.onerror = () => {
      loading = null;
      reject(new Error("The map couldn't load. Type your address instead."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

// Where the map opens if the phone doesn't share its location: Guindulman town.
const TOWN: Pin = { lat: 9.7626, lng: 124.4887 };

/**
 * "Set my delivery location": uses the phone's GPS when allowed, otherwise opens on Guindulman.
 * The pin stays in the middle; the customer moves the map until it sits on their door.
 */
export function DeliveryPin({
  value,
  onChange,
  onUnavailable,
  rule,
}: {
  value: Pin | null;
  /** The café's location and delivery limits, to draw on the map. */
  rule?: { cafe: Pin | null; baseKm: number; maxKm: number };
  onChange: (p: Pin | null) => void;
  /** Called when the map can't load, so a typed address is accepted on its own. */
  onUnavailable?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);

  useEffect(() => {
    if (!open || !box.current || map.current) return;
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !box.current) return;
        const start = value ?? TOWN;
        const m = L.map(box.current, { zoomControl: true }).setView(
          [start.lat, start.lng],
          value ? 18 : 15,
        );
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(m);
        if (rule?.cafe) {
          // The café, the area the base fee covers, and the furthest the café delivers.
          L.circle([rule.cafe.lat, rule.cafe.lng], {
            radius: rule.maxKm * 1000,
            color: "#c9945e",
            weight: 2,
            dashArray: "6 6",
            fill: false,
            interactive: false,
          }).addTo(m);
          L.circle([rule.cafe.lat, rule.cafe.lng], {
            radius: rule.baseKm * 1000,
            color: "#2f6b3f",
            weight: 2,
            fillColor: "#2f6b3f",
            fillOpacity: 0.06,
            interactive: false,
          }).addTo(m);
          L.circleMarker([rule.cafe.lat, rule.cafe.lng], {
            radius: 6,
            color: "#fffdf9",
            weight: 2,
            fillColor: "#2b1a10",
            fillOpacity: 1,
            interactive: false,
          })
            .bindTooltip("Stickybuns Cafe", { direction: "top" })
            .addTo(m);
        }
        const report = () => {
          const c = m.getCenter();
          onChange({
            lat: Number(c.lat.toFixed(6)),
            lng: Number(c.lng.toFixed(6)),
          });
        };
        m.on("moveend", report);
        map.current = m;
        if (!value && "geolocation" in navigator) {
          setStatus("Finding your location…");
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              m.setView([pos.coords.latitude, pos.coords.longitude], 18);
              setStatus("Move the map so the pin is on your door.");
            },
            () => {
              setStatus(
                "Location is off. Move the map so the pin is on your door.",
              );
              report();
            },
            { enableHighAccuracy: true, timeout: 10000 },
          );
        } else {
          report();
          setStatus("Move the map so the pin is on your door.");
        }
      })
      .catch((e: Error) => {
        setStatus(e.message);
        onUnavailable?.();
      });
    return () => {
      cancelled = true;
    };
  }, [open, value, onChange, onUnavailable, rule]);

  useEffect(() => () => map.current?.remove(), []);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-xs border hairline px-4 py-3 text-left transition-colors duration-200 hover:border-caramel-soft"
      >
        <span>
          <span className="block font-medium">
            {value ? "Change my delivery location" : "Set my delivery location"}
          </span>
          <span className="block text-[0.8125rem] text-warmgray">
            Use your GPS, or move the map to your door
          </span>
        </span>
        <span aria-hidden="true" className="text-xl text-warmgray">
          ›
        </span>
      </button>
    );
  }
  return (
    <div>
      <div className="relative overflow-hidden rounded-xs border hairline">
        <div
          ref={box}
          className="h-56 w-full"
          aria-label="Map. Move it so the pin sits on your door."
        />
        {/* The pin stays in the centre; the map moves under it. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 36"
          className="pointer-events-none absolute top-1/2 left-1/2 z-[500] h-9 w-6 -translate-x-1/2 -translate-y-full"
        >
          <path
            d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 36 12 36s12-15.5 12-24.3C24 5.2 18.6 0 12 0z"
            fill="#9a5b22"
          />
          <circle cx="12" cy="11.5" r="4.5" fill="#fffdf9" />
        </svg>
      </div>
      <p className="mt-2 text-[0.8125rem] text-warmgray" role="status">
        {status}
      </p>
      {value && (
        <p className="tabular text-[0.8125rem] text-warmgray">
          Pinned at {value.lat}, {value.lng}{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              map.current?.remove();
              map.current = null;
              setOpen(false);
            }}
          >
            Done
          </button>
        </p>
      )}
    </div>
  );
}
