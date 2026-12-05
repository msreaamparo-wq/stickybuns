"use client";
import { useCallback, useEffect, useRef, useState } from "react";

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

// Satellite photos (Esri World Imagery, free with the credit shown on the map) with place names on
// top, so customers can recognise their roof and road. The street map stays one tap away.
const SATELLITE =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const PLACE_NAMES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
const STREETS = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * "Set my delivery location": opens a full-screen satellite map at the phone's GPS position.
 * The pin stays in the middle; the customer moves the map until it sits on their door, then
 * taps "Use this location".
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
  const [satellite, setSatellite] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layers = useRef<{ sat: any; names: any; streets: any } | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  // Read inside effects without re-running them when the parent re-renders.
  const latest = useRef({ value, onChange, onUnavailable, rule });
  useEffect(() => {
    latest.current = { value, onChange, onUnavailable, rule };
  });

  const locate = useCallback((m: any) => {
    if (!("geolocation" in navigator)) {
      setStatus(
        "Your phone doesn't share its location. Move the map so the pin is on your door.",
      );
      return;
    }
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        m.setView([pos.coords.latitude, pos.coords.longitude], 19);
        setStatus("Move the map so the pin is on your door.");
      },
      () =>
        setStatus("Location is off. Move the map so the pin is on your door."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  const close = useCallback(() => {
    map.current?.remove();
    map.current = null;
    layers.current = null;
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  useEffect(() => {
    if (!open || !box.current || map.current) return;
    let cancelled = false;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    loadLeaflet()
      .then((L) => {
        if (cancelled || !box.current) return;
        const { value: v, rule: r } = latest.current;
        const start = v ?? TOWN;
        const m = L.map(box.current, { zoomControl: false }).setView(
          [start.lat, start.lng],
          v ? 19 : 15,
        );
        L.control.zoom({ position: "topright" }).addTo(m);
        const sat = L.tileLayer(SATELLITE, {
          maxNativeZoom: 18,
          maxZoom: 20,
          attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
        });
        const names = L.tileLayer(PLACE_NAMES, {
          maxNativeZoom: 18,
          maxZoom: 20,
        });
        const streets = L.tileLayer(STREETS, {
          maxNativeZoom: 19,
          maxZoom: 20,
          attribution: "© OpenStreetMap contributors",
        });
        sat.addTo(m);
        names.addTo(m);
        layers.current = { sat, names, streets };
        if (r?.cafe) {
          // The café, the area the base fee covers, and the furthest the café delivers.
          L.circle([r.cafe.lat, r.cafe.lng], {
            radius: r.maxKm * 1000,
            color: "#f2c48d",
            weight: 2,
            dashArray: "6 6",
            fill: false,
            interactive: false,
          }).addTo(m);
          L.circle([r.cafe.lat, r.cafe.lng], {
            radius: r.baseKm * 1000,
            color: "#7fd18f",
            weight: 2,
            fillColor: "#7fd18f",
            fillOpacity: 0.06,
            interactive: false,
          }).addTo(m);
          L.circleMarker([r.cafe.lat, r.cafe.lng], {
            radius: 7,
            color: "#fffdf9",
            weight: 2,
            fillColor: "#3a2419",
            fillOpacity: 1,
            interactive: false,
          })
            .bindTooltip("Stickybuns Cafe", {
              direction: "top",
              permanent: false,
            })
            .addTo(m);
        }
        const report = () => {
          const c = m.getCenter();
          latest.current.onChange({
            lat: Number(c.lat.toFixed(6)),
            lng: Number(c.lng.toFixed(6)),
          });
        };
        m.on("moveend", report);
        map.current = m;
        // The sheet has just appeared; let Leaflet measure it.
        setTimeout(() => m.invalidateSize(), 50);
        if (v) {
          report();
          setStatus("Move the map so the pin is on your door.");
        } else {
          locate(m);
        }
      })
      .catch((e: Error) => {
        setStatus(e.message);
        latest.current.onUnavailable?.();
      });
    return () => {
      cancelled = true;
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, locate]);

  // Switch between satellite and the street map.
  useEffect(() => {
    const m = map.current;
    const l = layers.current;
    if (!m || !l) return;
    if (satellite) {
      m.removeLayer(l.streets);
      l.sat.addTo(m);
      l.names.addTo(m);
    } else {
      m.removeLayer(l.sat);
      m.removeLayer(l.names);
      l.streets.addTo(m);
    }
  }, [satellite]);

  useEffect(() => () => map.current?.remove(), []);

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-xs border hairline px-4 py-3 text-left transition-colors duration-200 hover:border-caramel-soft"
      >
        <span>
          <span className="block font-medium">
            {value ? "Change my delivery location" : "Set my delivery location"}
          </span>
          <span className="block text-[0.8125rem] text-warmgray">
            Opens a satellite map at your GPS location
          </span>
        </span>
        <span aria-hidden="true" className="text-xl text-warmgray">
          ›
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-title"
          className="fixed inset-0 z-[70] flex flex-col bg-chocolate md:p-6"
        >
          <div className="flex flex-1 flex-col overflow-hidden bg-ivory md:mx-auto md:w-full md:max-w-4xl md:rounded-[var(--radius-lg)]">
            <div className="flex items-center justify-between gap-3 border-b hairline px-4 py-3">
              <h2
                id="pin-title"
                className="text-[1.25rem] leading-tight"
                style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}
              >
                Pin your delivery location
              </h2>
              <button
                ref={closeBtn}
                type="button"
                onClick={close}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-cream"
                aria-label="Close the map"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="relative flex-1">
              <div
                ref={box}
                className="absolute inset-0"
                aria-label="Map. Move it so the pin sits on your door."
              />
              {/* The pin stays in the centre; the map moves under it. */}
              <svg
                aria-hidden="true"
                viewBox="0 0 24 36"
                className="pointer-events-none absolute top-1/2 left-1/2 z-[500] h-12 w-8 -translate-x-1/2 -translate-y-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
              >
                <path
                  d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 36 12 36s12-15.5 12-24.3C24 5.2 18.6 0 12 0z"
                  fill="#d9472b"
                />
                <circle cx="12" cy="11.5" r="4.5" fill="#fffdf9" />
              </svg>
              <div className="absolute top-3 left-3 z-[600] flex rounded-full bg-ivory p-1 text-[0.875rem] shadow-md">
                {[
                  [true, "Satellite"],
                  [false, "Map"],
                ].map(([on, label]) => (
                  <button
                    key={String(label)}
                    type="button"
                    aria-pressed={satellite === on}
                    onClick={() => setSatellite(on as boolean)}
                    className={`rounded-full px-4 py-1.5 font-medium ${satellite === on ? "bg-espresso text-ivory" : "text-espresso"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => map.current && locate(map.current)}
                className="absolute right-3 bottom-3 z-[600] inline-flex items-center gap-2 rounded-full bg-ivory px-4 py-2.5 text-[0.9375rem] font-medium shadow-md"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                </svg>
                My location
              </button>
            </div>

            <div className="border-t hairline px-4 py-3">
              <p className="text-[0.875rem] text-warmgray" role="status">
                {status}
              </p>
              <button
                type="button"
                onClick={close}
                disabled={!value}
                className="btn btn-primary mt-3 w-full"
              >
                Use this location
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
