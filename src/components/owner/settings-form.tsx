"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettings, type SettingsInput } from "@/app/actions/owner";
import type { BusinessSettings, OrderType, PaymentMethod } from "@/lib/types";
import { ImageUpload } from "./image-upload";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export function SettingsForm({ s }: { s: BusinessSettings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [v, setV] = useState({
    business_name: s.business_name,
    address: s.address ?? "",
    phone: s.phone ?? "",
    instagram_url: s.instagram_url ?? "",
    tagline: s.tagline ?? "",
    intro_text: s.intro_text ?? "",
    about_text: s.about_text ?? "",
    background_text: s.background_text ?? "",
    philosophy_text: s.philosophy_text ?? "",
    hero_image_url: s.hero_image_url,
    accepting_orders: s.accepting_orders,
    enabled_order_types: s.enabled_order_types,
    delivery_confirmed: s.delivery_confirmed,
    enabled_payment_methods: s.enabled_payment_methods,
    gcash_account_name: s.gcash_account_name ?? "",
    gcash_number: s.gcash_number ?? "",
    service_fee: String(s.service_fee ?? 0),
    delivery_fee: String(s.delivery_fee ?? 0),
    delivery_area: s.delivery_area ?? "",
    cafe_location: s.cafe_lat != null && s.cafe_lng != null ? `${s.cafe_lat}, ${s.cafe_lng}` : "",
    delivery_base_km: String(s.delivery_base_km ?? 4),
    delivery_per_km: String(s.delivery_per_km ?? 0),
    delivery_max_km: String(s.delivery_max_km ?? 15),
    scheduled_pickup: s.scheduled_pickup ?? true,
  });
  const [hours, setHours] = useState(
    DAYS.map((day) => {
      const h = s.opening_hours.find((x) => x.day === day);
      return { day, closed: h?.closed ?? !h, open: h?.open ?? "08:00", close: h?.close ?? "18:00" };
    }),
  );
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((p) => ({ ...p, [k]: val }));
  const toggle = <T extends string>(list: T[], item: T, on: boolean) => (on ? [...new Set([...list, item])] : list.filter((x) => x !== item));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const payload: SettingsInput = { ...v, opening_hours: hours };
    start(async () => {
      const res = await saveSettings(payload);
      setMsg(res.ok ? { ok: true, text: "Settings saved. The website shows them now." } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  }

  const text = (k: "business_name" | "address" | "phone" | "instagram_url" | "tagline", label: string, max: number, type = "text") => (
    <div>
      <label htmlFor={`s-${k}`} className="field-label">{label}</label>
      <input id={`s-${k}`} type={type} className="input" maxLength={max} value={v[k]} onChange={(e) => set(k, e.target.value)} />
    </div>
  );
  const area = (k: "intro_text" | "about_text" | "background_text" | "philosophy_text", label: string, max: number, hint?: string) => (
    <div>
      <label htmlFor={`s-${k}`} className="field-label">{label}</label>
      <textarea id={`s-${k}`} className="input" rows={3} maxLength={max} value={v[k]} onChange={(e) => set(k, e.target.value)} />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="max-w-4xl space-y-10">
      <section className="panel space-y-5 p-6">
        <h2 className="text-2xl">Business details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("business_name", "Business name", 120)}
          {text("phone", "Contact number", 40, "tel")}
        </div>
        {text("address", "Address", 300)}
        {text("instagram_url", "Instagram link", 300, "url")}
      </section>

      <section className="panel p-6">
        <h2 className="text-2xl">Opening hours</h2>
        <ul className="mt-4 divide-y divide-beige">
          {hours.map((h, i) => (
            <li key={h.day} className="flex flex-wrap items-center gap-4 py-3">
              <span className="w-28 font-medium">{h.day}</span>
              <label className="flex items-center gap-2 text-[0.9375rem]">
                <input type="checkbox" checked={h.closed} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)))} /> Closed
              </label>
              {!h.closed && (
                <>
                  <label className="sr-only" htmlFor={`open-${i}`}>{h.day} opens</label>
                  <input id={`open-${i}`} type="time" className="input min-h-10 w-36 py-2" value={h.open} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)))} />
                  <span aria-hidden="true">to</span>
                  <label className="sr-only" htmlFor={`close-${i}`}>{h.day} closes</label>
                  <input id={`close-${i}`} type="time" className="input min-h-10 w-36 py-2" value={h.close} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)))} />
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel space-y-5 p-6">
        <h2 className="text-2xl">Homepage and about text</h2>
        {text("tagline", "Short line (footer and about page)", 200)}
        {area("intro_text", "Homepage introduction", 600, "One or two sentences under the hero headline.")}
        {area("background_text", "Background", 2000)}
        {area("about_text", "About the café", 2000)}
        {area("philosophy_text", "Quote on the homepage", 400)}
        <ImageUpload bucket="sb-gallery-photos" value={v.hero_image_url} onChange={(u) => set("hero_image_url", u)} label="Homepage photo" />
      </section>

      <section className="panel space-y-5 p-6">
        <h2 className="text-2xl">Online ordering</h2>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" checked={v.accepting_orders} onChange={(e) => set("accepting_orders", e.target.checked)} />
          <span><span className="font-medium">Accept online orders</span><span className="block text-[0.875rem] text-warmgray">Turn off to pause checkout. Customers can still see the menu.</span></span>
        </label>
        <fieldset>
          <legend className="field-label">Order types</legend>
          <div className="flex flex-wrap gap-6">
            {(["pickup", "dine_in", "delivery"] as OrderType[]).map((t) => (
              <label key={t} className="flex items-center gap-2">
                <input type="checkbox" checked={v.enabled_order_types.includes(t)} disabled={t === "delivery" && !v.delivery_confirmed}
                  onChange={(e) => set("enabled_order_types", toggle(v.enabled_order_types, t, e.target.checked))} />
                {t === "pickup" ? "Pickup" : t === "dine_in" ? "Dine-in" : "Delivery"}
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={v.delivery_confirmed}
              onChange={(e) => { set("delivery_confirmed", e.target.checked); if (!e.target.checked) set("enabled_order_types", v.enabled_order_types.filter((x) => x !== "delivery")); }} />
            <span className="text-[0.9375rem]">I confirm Stickybuns Cafe offers delivery. Leave this off if you only do takeaway and dine-in.</span>
          </label>
          {v.delivery_confirmed && (
            <div className="mt-4 grid gap-5 sm:grid-cols-[1fr_12rem]">
              <div>
                <label htmlFor="s-darea" className="field-label">Where the café delivers</label>
                <input id="s-darea" className="input" maxLength={200} placeholder="Guindulman town proper" value={v.delivery_area} onChange={(e) => set("delivery_area", e.target.value)} />
                <p className="field-hint">Shown to customers before they choose delivery. Required to turn delivery on.</p>
              </div>
              <div>
                <label htmlFor="s-dfee" className="field-label">Delivery fee (₱)</label>
                <input id="s-dfee" type="number" min="0" max="1000" step="0.01" className="input tabular" value={v.delivery_fee} onChange={(e) => set("delivery_fee", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="s-cloc" className="field-label">Café location on the map (latitude, longitude)</label>
                <input id="s-cloc" className="input tabular" placeholder="9.76, 124.48" value={v.cafe_location} onChange={(e) => set("cafe_location", e.target.value)} />
                <p className="field-hint">In Google Maps, press and hold on the café: the numbers it shows go here. With a location set, the fee goes by distance.</p>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                <div>
                  <label htmlFor="s-dbase" className="field-label">Base fee covers (km)</label>
                  <input id="s-dbase" type="number" min="0" max="100" step="0.5" className="input tabular" value={v.delivery_base_km} onChange={(e) => set("delivery_base_km", e.target.value)} />
                </div>
                <div>
                  <label htmlFor="s-dper" className="field-label">Each km after (₱)</label>
                  <input id="s-dper" type="number" min="0" max="1000" step="1" className="input tabular" value={v.delivery_per_km} onChange={(e) => set("delivery_per_km", e.target.value)} />
                </div>
                <div>
                  <label htmlFor="s-dmax" className="field-label">Delivers up to (km)</label>
                  <input id="s-dmax" type="number" min="1" max="100" step="0.5" className="input tabular" value={v.delivery_max_km} onChange={(e) => set("delivery_max_km", e.target.value)} />
                </div>
              </div>
            </div>
          )}
          <label className="mt-4 flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={v.scheduled_pickup} onChange={(e) => set("scheduled_pickup", e.target.checked)} />
            <span><span className="font-medium">Let customers choose a pickup time</span><span className="block text-[0.875rem] text-warmgray">Times are offered within opening hours, up to 3 open days ahead. Off means pickup as soon as possible only.</span></span>
          </label>
        </fieldset>
        <fieldset>
          <legend className="field-label">Payment methods</legend>
          <div className="flex flex-wrap gap-6">
            {(["cash", "gcash"] as PaymentMethod[]).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input type="checkbox" checked={v.enabled_payment_methods.includes(m)}
                  onChange={(e) => set("enabled_payment_methods", toggle(v.enabled_payment_methods, m, e.target.checked))} />
                {m === "cash" ? "Cash" : "GCash"}
              </label>
            ))}
          </div>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="s-gname" className="field-label">GCash account name</label>
              <input id="s-gname" className="input" maxLength={120} value={v.gcash_account_name} onChange={(e) => set("gcash_account_name", e.target.value)} />
            </div>
            <div>
              <label htmlFor="s-gnum" className="field-label">GCash number</label>
              <input id="s-gnum" className="input tabular" inputMode="tel" maxLength={20} placeholder="09XX XXX XXXX" value={v.gcash_number} onChange={(e) => set("gcash_number", e.target.value)} />
            </div>
          </div>
          <p className="field-hint">Only enter the café&apos;s own verified GCash details. GCash payments are marked paid by staff after they see the money arrive.</p>
        </fieldset>
        <div className="max-w-48">
          <label htmlFor="s-fee" className="field-label">Service fee per order (₱)</label>
          <input id="s-fee" type="number" min="0" step="0.01" className="input tabular" value={v.service_fee} onChange={(e) => set("service_fee", e.target.value)} />
        </div>
      </section>

      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
