"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveSettings, type SettingsInput } from "@/app/actions/owner";
import type { BusinessSettings, OrderType, PaymentMethod } from "@/lib/types";
import { ImageUpload } from "./image-upload";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

type Hours = { day: (typeof DAYS)[number]; closed: boolean; open: string; close: string };

const SECTIONS = {
  business: { title: "Business information", keys: ["business_name", "phone", "address", "instagram_url"] },
  hours: { title: "Opening hours", keys: ["opening_hours"] },
  website: { title: "Website and homepage", keys: ["tagline", "intro_text", "background_text", "about_text", "philosophy_text", "hero_image_url"] },
  ordering: {
    title: "Online ordering",
    keys: ["accepting_orders", "enabled_order_types", "delivery_confirmed", "delivery_area", "delivery_fee", "cafe_location",
      "delivery_base_km", "delivery_per_km", "delivery_max_km", "scheduled_pickup", "service_fee"],
  },
  payment: { title: "Payment settings", keys: ["enabled_payment_methods", "gcash_account_name", "gcash_number"] },
} as const;
type SectionId = keyof typeof SECTIONS;

function initialValues(s: BusinessSettings) {
  return {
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
    opening_hours: DAYS.map((day): Hours => {
      const h = s.opening_hours.find((x) => x.day === day);
      return { day, closed: h?.closed ?? !h, open: h?.open ?? "08:00", close: h?.close ?? "18:00" };
    }),
  };
}
type Values = ReturnType<typeof initialValues>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function Section({ id, title, hint, dirty, pending, msg, onSave, onDiscard, children }: {
  id: SectionId; title: string; hint?: string; dirty: boolean; pending: boolean; msg: { ok: boolean; text: string } | null;
  onSave: () => void; onDiscard: () => void; children: React.ReactNode;
}) {
  return (
    <form id={`settings-${id}`} aria-labelledby={`settings-${id}-h`} className="panel scroll-mt-6 p-5 sm:p-6"
      onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={`settings-${id}-h`} className="text-2xl">{title}</h2>
          {hint && <p className="mt-1 text-[0.9375rem] text-warmgray">{hint}</p>}
        </div>
        {dirty && <span className="badge bg-[#f8efdc] text-warning">Unsaved changes</span>}
      </div>
      <div className="mt-5 space-y-5">{children}</div>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t hairline pt-4">
        <button type="submit" className="btn btn-primary min-h-11" disabled={pending || !dirty}>{pending ? "Saving…" : `Save ${title.toLowerCase()}`}</button>
        {dirty && <button type="button" className="btn btn-quiet min-h-11" disabled={pending} onClick={onDiscard}>Discard changes</button>}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-[0.9375rem] ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}

export function SettingsForm({ s }: { s: BusinessSettings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saving, setSaving] = useState<SectionId | null>(null);
  const [msgs, setMsgs] = useState<Partial<Record<SectionId, { ok: boolean; text: string }>>>({});
  const [saved, setSaved] = useState<Values>(() => initialValues(s));
  const [v, setV] = useState<Values>(() => initialValues(s));
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));
  const toggle = <T extends string>(list: T[], item: T, on: boolean) => (on ? [...new Set([...list, item])] : list.filter((x) => x !== item));
  const hours = v.opening_hours;
  const setHours = (h: Hours[]) => set("opening_hours", h);
  const isDirty = (id: SectionId) => SECTIONS[id].keys.some((k) => !same(v[k], saved[k]));
  const anyDirty = (Object.keys(SECTIONS) as SectionId[]).some(isDirty);

  // Warn before leaving with unsaved changes: closing the tab, and links inside the app.
  useEffect(() => {
    if (!anyDirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("href")?.startsWith("#") || (a as HTMLAnchorElement).target === "_blank") return;
      if (!window.confirm("You have unsaved changes in Business settings. Leave without saving?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", onClick, true); };
  }, [anyDirty]);

  function save(id: SectionId) {
    const keys = SECTIONS[id].keys;
    // Only this section's edits are sent; every other field goes back exactly as last saved.
    const next = { ...saved, ...Object.fromEntries(keys.map((k) => [k, v[k]])) } as Values;
    setMsgs((m) => ({ ...m, [id]: undefined }));
    setSaving(id);
    start(async () => {
      const res = await saveSettings(next as SettingsInput);
      setSaving(null);
      if (!res.ok) return setMsgs((m) => ({ ...m, [id]: { ok: false, text: res.error } }));
      setSaved(next);
      setMsgs((m) => ({ ...m, [id]: { ok: true, text: "Saved. The website shows it now." } }));
      router.refresh();
    });
  }
  const discard = (id: SectionId) => {
    setV((cur) => ({ ...cur, ...Object.fromEntries(SECTIONS[id].keys.map((k) => [k, saved[k]])) }));
    setMsgs((m) => ({ ...m, [id]: undefined }));
  };
  const sec = (id: SectionId, hint?: string) => ({
    id, title: SECTIONS[id].title, hint, dirty: isDirty(id), pending: pending && saving === id, msg: msgs[id] ?? null,
    onSave: () => save(id), onDiscard: () => discard(id),
  });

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
    <div className="max-w-4xl">
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-1">
        {(Object.keys(SECTIONS) as SectionId[]).map((id) => (
          <a key={id} href={`#settings-${id}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xs px-3 text-[0.9375rem] hover:bg-cream">
            {SECTIONS[id].title}{isDirty(id) && <span className="size-1.5 rounded-full bg-caramel" aria-label="unsaved" />}
          </a>
        ))}
      </nav>
      <div className="space-y-8">
      <Section {...sec("business", "How customers find and contact the café.")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("business_name", "Business name", 120)}
          {text("phone", "Contact number", 40, "tel")}
        </div>
        {text("address", "Address", 300)}
        {text("instagram_url", "Instagram link", 300, "url")}
      </Section>

      <Section {...sec("hours", "Shown on the website. Pickup times are offered inside these hours.")}>
        <ul className="divide-y divide-beige">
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
      </Section>

      <Section {...sec("website", "The words and photo on the homepage and about page.")}>
        {text("tagline", "Short line (footer and about page)", 200)}
        {area("intro_text", "Homepage introduction", 600, "One or two sentences under the hero headline.")}
        {area("background_text", "Background", 2000)}
        {area("about_text", "About the café", 2000)}
        {area("philosophy_text", "Quote on the homepage", 400)}
        <ImageUpload bucket="sb-gallery-photos" value={v.hero_image_url} onChange={(u) => set("hero_image_url", u)} label="Homepage photo" />
      </Section>

      <Section {...sec("ordering", "What customers can order online, and the fees.")}>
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
        <div className="max-w-48">
          <label htmlFor="s-fee" className="field-label">Service fee per order (₱)</label>
          <input id="s-fee" type="number" min="0" step="0.01" className="input tabular" value={v.service_fee} onChange={(e) => set("service_fee", e.target.value)} />
        </div>
      </Section>

      <Section {...sec("payment", "How customers can pay. GCash needs the café's own verified details.")}>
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
      </Section>
      </div>
    </div>
  );
}
