"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveMenuEdits, setMenuApproval, setMenuVisibility, type MenuEdit } from "@/app/actions/menu-review";
import { formatPeso } from "@/lib/format";
import {
  approvalProblem,
  FLAG_LABEL,
  readPrice,
  reviewFlags,
  type ReviewFlag,
  type ReviewItem,
} from "@/lib/menu-review";

type DraftVariant = { id?: string; variant_name: string; price: string; is_active: boolean };
type Draft = { name: string; description: string; menu_group: string; category_id: string; base_price: string; variants: DraftVariant[] };
type Errors = { name?: string; description?: string; base_price?: string; variants?: Record<number, { name?: string; price?: string }> };
type Filter = "review" | "approved" | "hidden" | "all";
type Issue = "any" | ReviewFlag;
type Feedback = { kind: "ok" | "error"; text: string; details?: string[] } | null;

const toDraft = (i: ReviewItem): Draft => ({
  name: i.name,
  description: i.description ?? "",
  menu_group: i.menu_group ?? "",
  category_id: i.category_id ?? "",
  base_price: i.base_price === null ? "" : String(i.base_price),
  variants: i.variants.map((v) => ({ id: v.id, variant_name: v.variant_name, price: v.price === null ? "" : String(v.price), is_active: v.is_active })),
});

function validate(d: Draft): Errors {
  const e: Errors = {};
  if (!d.name.trim()) e.name = "Enter a name";
  else if (d.name.trim().length > 120) e.name = "Up to 120 characters";
  if (d.description.length > 1000) e.description = "Keep it under 1,000 characters";
  if (d.variants.length === 0) {
    const p = readPrice(d.base_price);
    if (!p.ok) e.base_price = p.error;
  } else {
    d.variants.forEach((v, i) => {
      const p = readPrice(v.price);
      const ve: { name?: string; price?: string } = {};
      if (!v.variant_name.trim()) ve.name = "Name this option";
      if (!p.ok) ve.price = p.error;
      else if (p.value === null) ve.price = "Enter a price";
      if (ve.name || ve.price) e.variants = { ...e.variants, [i]: ve };
    });
  }
  return e;
}
const hasErrors = (e: Errors) => Boolean(e.name || e.description || e.base_price || (e.variants && Object.keys(e.variants).length));

/** The item as it would be saved, for the approval rule and price summaries. */
function applied(i: ReviewItem, d: Draft): ReviewItem {
  return {
    ...i,
    name: d.name.trim(),
    base_price: readPrice(d.base_price).ok ? (readPrice(d.base_price) as { value: number | null }).value : null,
    variants: d.variants.map((v) => {
      const p = readPrice(v.price);
      return { ...v, price: p.ok ? p.value : null };
    }),
  };
}

function priceSummary(i: ReviewItem) {
  const active = i.variants.filter((v) => v.is_active);
  if (active.length === 0) return i.base_price === null ? "No price" : formatPeso(i.base_price);
  return active.map((v) => `${v.variant_name} ${v.price === null ? "–" : formatPeso(v.price)}`).join(" · ");
}

export function MenuReview({ items, categories }: { items: ReviewItem[]; categories: { id: string; name: string }[] }) {
  const [saved, setSaved] = useState(items);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => Object.fromEntries(items.map((i) => [i.id, toDraft(i)])));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>(items.some((i) => !i.price_approved) ? "review" : "all");
  const [issue, setIssue] = useState<Issue>("any");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [confirm, setConfirm] = useState<"approve" | "withdraw" | null>(null);
  const [busy, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const more = useRef<HTMLDetailsElement>(null);
  const closeMore = () => more.current?.removeAttribute("open");

  const catNames = useMemo(() => categories.map((c) => c.name), [categories]);
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const byId = useMemo(() => new Map(saved.map((i) => [i.id, i])), [saved]);

  const dirtyIds = saved.filter((i) => JSON.stringify(drafts[i.id]) !== JSON.stringify(toDraft(i))).map((i) => i.id);
  const errorsFor = (id: string) => validate(drafts[id]);
  const invalidDirty = dirtyIds.filter((id) => hasErrors(errorsFor(id)));

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (dirtyIds.length === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyIds.length]);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (confirm && !d.open) d.showModal();
    if (!confirm && d.open) d.close();
  }, [confirm]);

  const flagsOf = (i: ReviewItem) => reviewFlags(applied(i, drafts[i.id]), catNames);
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const visible = saved.filter((i) => {
    if (filter === "review" && i.price_approved) return false;
    if (filter === "approved" && !i.price_approved) return false;
    if (filter === "hidden" && i.is_published) return false;
    if (category !== "all" && i.category_id !== category) return false;
    if (issue !== "any" && !flagsOf(i).includes(issue)) return false;
    return !query.trim() || norm(`${drafts[i.id].name} ${i.name}`).includes(norm(query.trim()));
  });

  const counts = {
    review: saved.filter((i) => !i.price_approved).length,
    approved: saved.filter((i) => i.price_approved).length,
    hidden: saved.filter((i) => !i.is_published).length,
    all: saved.length,
  };
  const issueCount = (f: ReviewFlag) => saved.filter((i) => flagsOf(i).includes(f)).length;

  const setDraft = (id: string, patch: Partial<Draft>) => setDrafts((all) => ({ ...all, [id]: { ...all[id], ...patch } }));
  const setVariant = (id: string, idx: number, patch: Partial<DraftVariant>) =>
    setDrafts((all) => ({ ...all, [id]: { ...all[id], variants: all[id].variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)) } }));
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allVisibleSelected = visible.length > 0 && visible.every((i) => selected.has(i.id));
  const selectVisible = () =>
    setSelected((s) => {
      const n = new Set(s);
      visible.forEach((i) => (allVisibleSelected ? n.delete(i.id) : n.add(i.id)));
      return n;
    });

  function saveAll() {
    setFeedback(null);
    if (invalidDirty.length) {
      setShowErrors(true);
      setFeedback({
        kind: "error",
        text: `Fix ${invalidDirty.length === 1 ? "1 item" : `${invalidDirty.length} items`} before saving. Nothing was saved.`,
        details: invalidDirty.map((id) => drafts[id].name || byId.get(id)!.name),
      });
      return;
    }
    const edits: MenuEdit[] = dirtyIds.map((id) => {
      const d = drafts[id];
      const edit: MenuEdit = {
        id,
        name: d.name.trim(),
        description: d.description.trim(),
        menu_group: d.menu_group.trim(),
        category_id: d.category_id || null,
      };
      if (d.variants.length)
        edit.variants = d.variants.map((v) => ({
          id: v.id!,
          variant_name: v.variant_name.trim(),
          price: (readPrice(v.price) as { value: number }).value,
          is_active: v.is_active,
        }));
      else edit.base_price = (readPrice(d.base_price) as { value: number | null }).value;
      return edit;
    });
    start(async () => {
      const res = await saveMenuEdits(edits);
      if (!res.ok) {
        setFeedback({ kind: "error", text: res.error, details: res.details });
        return;
      }
      // The database now holds exactly these values.
      setSaved((list) =>
        list.map((i) => {
          if (!dirtyIds.includes(i.id)) return i;
          const a = applied(i, drafts[i.id]);
          return {
            ...a,
            description: drafts[i.id].description.trim() || null,
            menu_group: drafts[i.id].menu_group.trim() || null,
            category_id: drafts[i.id].category_id || null,
          };
        }),
      );
      setDrafts((all) => {
        const next = { ...all };
        for (const id of dirtyIds) next[id] = { ...all[id], name: all[id].name.trim(), description: all[id].description.trim(), menu_group: all[id].menu_group.trim() };
        return next;
      });
      setShowErrors(false);
      setFeedback({ kind: "ok", text: `Saved ${edits.length === 1 ? "1 item" : `${edits.length} items`}. Approval didn't change.` });
    });
  }

  function discard() {
    setDrafts(Object.fromEntries(saved.map((i) => [i.id, toDraft(i)])));
    setShowErrors(false);
    setFeedback(null);
  }

  // What "Approve selected" would do, item by item.
  const plan = [...selected].map((id) => {
    const i = byId.get(id)!;
    const reason = i.price_approved
      ? "Already approved"
      : dirtyIds.includes(id)
        ? "Save your changes first"
        : approvalProblem(i);
    return { item: i, reason };
  });
  const ready = plan.filter((p) => !p.reason);
  const blocked = plan.filter((p) => p.reason && p.reason !== "Already approved");
  const approvedSelected = [...selected].filter((id) => byId.get(id)?.price_approved);

  function runApproval(ids: string[], approve: boolean) {
    start(async () => {
      const res = await setMenuApproval(ids, approve);
      setConfirm(null);
      if (!res.ok) {
        setFeedback({ kind: "error", text: res.error, details: res.details });
        return;
      }
      setSaved((list) => list.map((i) => (ids.includes(i.id) ? { ...i, price_approved: approve } : i)));
      setSelected(new Set());
      setFeedback({
        kind: "ok",
        text: approve
          ? `Approved ${ids.length === 1 ? "1 item" : `${ids.length} items`}. ${ids.length === 1 ? "It" : "They"} can be ordered online if shown on the menu.`
          : `Withdrew approval for ${ids.length === 1 ? "1 item" : `${ids.length} items`}. ${ids.length === 1 ? "It shows" : "They show"} as "Price to be confirmed".`,
      });
    });
  }

  function runVisibility(published: boolean) {
    const ids = [...selected];
    start(async () => {
      const res = await setMenuVisibility(ids, published);
      if (!res.ok) {
        setFeedback({ kind: "error", text: res.error, details: res.details });
        return;
      }
      setSaved((list) => list.map((i) => (ids.includes(i.id) ? { ...i, is_published: published } : i)));
      setSelected(new Set());
      setFeedback({ kind: "ok", text: `${published ? "Showing" : "Hid"} ${ids.length === 1 ? "1 item" : `${ids.length} items`} ${published ? "on" : "from"} the menu.` });
    });
  }

  return (
    <div>
      <dl className="mb-6 flex flex-wrap gap-x-8 gap-y-2 text-[0.9375rem]">
        <div><dt className="inline text-warmgray">Need approval: </dt><dd className="tabular inline font-semibold">{counts.review}</dd></div>
        <div><dt className="inline text-warmgray">Approved: </dt><dd className="tabular inline font-semibold">{counts.approved}</dd></div>
        <div><dt className="inline text-warmgray">Options to rename: </dt><dd className="tabular inline font-semibold">{issueCount("placeholder_options")}</dd></div>
        <div><dt className="inline text-warmgray">Possible group records: </dt><dd className="tabular inline font-semibold">{issueCount("possible_group")}</dd></div>
        <div><dt className="inline text-warmgray">Without a description: </dt><dd className="tabular inline font-semibold">{issueCount("no_description")}</dd></div>
      </dl>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <nav aria-label="Filter items" className="flex flex-wrap gap-1">
          {([["review", "Need approval"], ["approved", "Approved"], ["hidden", "Hidden"], ["all", "All"]] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k}
              className={`rounded-xs px-3 py-1.5 text-[0.9375rem] transition-colors duration-200 ${filter === k ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>
              {label} <span className="tabular opacity-70">{counts[k]}</span>
            </button>
          ))}
        </nav>
        <div className="grid gap-3 sm:grid-cols-3 lg:w-[640px]">
          <div>
            <label htmlFor="mr-q" className="field-label text-[0.875rem]">Search</label>
            <input id="mr-q" type="search" className="input min-h-10 py-2" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Item name" />
          </div>
          <div>
            <label htmlFor="mr-cat" className="field-label text-[0.875rem]">Category</label>
            <select id="mr-cat" className="input min-h-10 py-2" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="mr-issue" className="field-label text-[0.875rem]">Show</label>
            <select id="mr-issue" className="input min-h-10 py-2" value={issue} onChange={(e) => setIssue(e.target.value as Issue)}>
              <option value="any">Every item</option>
              {(Object.keys(FLAG_LABEL) as ReviewFlag[]).map((f) => <option key={f} value={f}>{FLAG_LABEL[f]}</option>)}
            </select>
          </div>
        </div>
      </div>

      {feedback && (
        <div role={feedback.kind === "error" ? "alert" : "status"}
          className={`mb-4 rounded-xs px-4 py-3 text-[0.9375rem] ${feedback.kind === "error" ? "bg-[#f9e6e1] text-danger" : "bg-[#e6efe3] text-success"}`}>
          <p className="font-medium">{feedback.text}</p>
          {feedback.details && feedback.details.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5">{feedback.details.map((d) => <li key={d}>{d}</li>)}</ul>
          )}
        </div>
      )}

      <div className="panel">
        <div className="hidden grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-4 border-b hairline px-4 py-2.5 text-[0.8125rem] text-warmgray lg:grid">
          <span>
            <input type="checkbox" aria-label="Select every item shown" checked={allVisibleSelected} onChange={selectVisible} />
          </span>
          <span>Item</span>
          <span>Description</span>
          <span>Price and options</span>
          <span>Status</span>
        </div>
        <div className="flex items-center gap-3 border-b hairline px-4 py-2.5 text-[0.875rem] lg:hidden">
          <input id="mr-all" type="checkbox" checked={allVisibleSelected} onChange={selectVisible} />
          <label htmlFor="mr-all">Select every item shown</label>
        </div>

        {visible.length === 0 ? (
          <p className="p-10 text-center text-warmgray">
            {filter === "review" && counts.review === 0 ? "Every item is approved." : "No items match. Try another filter."}
          </p>
        ) : (
          <ul className="divide-y divide-beige">
            {visible.map((i) => {
              const d = drafts[i.id];
              const e = showErrors || dirtyIds.includes(i.id) ? errorsFor(i.id) : {};
              const flags = flagsOf(i);
              const problem = approvalProblem(applied(i, d));
              const dirty = dirtyIds.includes(i.id);
              const fid = (s: string) => `mr-${s}-${i.id}`;
              return (
                <li key={i.id} className={`grid gap-4 px-4 py-4 lg:grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] ${dirty ? "bg-[#fbf5ea]" : ""}`}>
                  <div className="flex items-start gap-3 lg:block">
                    <input type="checkbox" className="mt-2.5" checked={selected.has(i.id)} onChange={() => toggle(i.id)} aria-label={`Select ${i.name}`} />
                    <span className="font-semibold lg:hidden">{i.name}</span>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label htmlFor={fid("name")} className="sr-only">Name of {i.name}</label>
                      <input id={fid("name")} className="input min-h-10 py-2 font-semibold" value={d.name} maxLength={120}
                        aria-invalid={Boolean(e.name)} aria-describedby={e.name ? fid("name-err") : undefined}
                        onChange={(ev) => setDraft(i.id, { name: ev.target.value })} />
                      {e.name && <p id={fid("name-err")} className="mt-1 text-[0.8125rem] text-danger">{e.name}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor={fid("cat")} className="text-[0.8125rem] text-warmgray">Category</label>
                        <select id={fid("cat")} className="input min-h-9 py-1.5 text-[0.875rem]" value={d.category_id}
                          onChange={(ev) => setDraft(i.id, { category_id: ev.target.value })}>
                          <option value="">No category</option>
                          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={fid("grp")} className="text-[0.8125rem] text-warmgray">Group (optional)</label>
                        <input id={fid("grp")} className="input min-h-9 py-1.5 text-[0.875rem]" value={d.menu_group} maxLength={40}
                          onChange={(ev) => setDraft(i.id, { menu_group: ev.target.value })} />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor={fid("desc")} className="text-[0.8125rem] text-warmgray lg:sr-only">Description of {i.name}</label>
                    <textarea id={fid("desc")} className="input py-2 text-[0.9375rem]" rows={3} maxLength={1000} value={d.description}
                      placeholder="Only what you've confirmed (no guessed ingredients)"
                      onChange={(ev) => setDraft(i.id, { description: ev.target.value })} />
                    {e.description && <p className="mt-1 text-[0.8125rem] text-danger">{e.description}</p>}
                  </div>

                  <div>
                    {d.variants.length === 0 ? (
                      <div>
                        <label htmlFor={fid("price")} className="text-[0.8125rem] text-warmgray">Price (₱)</label>
                        <input id={fid("price")} className="input tabular min-h-10 py-2" inputMode="decimal" value={d.base_price}
                          placeholder="Not set" aria-invalid={Boolean(e.base_price)} aria-describedby={e.base_price ? fid("price-err") : undefined}
                          onChange={(ev) => setDraft(i.id, { base_price: ev.target.value })} />
                        {e.base_price && <p id={fid("price-err")} className="mt-1 text-[0.8125rem] text-danger">{e.base_price}</p>}
                      </div>
                    ) : (
                      <fieldset>
                        <legend className="text-[0.8125rem] text-warmgray">Options a customer chooses from</legend>
                        <ul className="mt-1 space-y-2">
                          {d.variants.map((v, idx) => {
                            const ve = e.variants?.[idx];
                            return (
                              <li key={v.id ?? idx} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] items-start gap-2">
                                <div>
                                  <label htmlFor={fid(`vn${idx}`)} className="sr-only">Option {idx + 1} name, {i.name}</label>
                                  <input id={fid(`vn${idx}`)} className="input min-h-9 py-1.5 text-[0.9375rem]" value={v.variant_name} maxLength={60}
                                    aria-invalid={Boolean(ve?.name)} onChange={(ev) => setVariant(i.id, idx, { variant_name: ev.target.value })} />
                                  {ve?.name && <p className="mt-1 text-[0.8125rem] text-danger">{ve.name}</p>}
                                </div>
                                <div>
                                  <label htmlFor={fid(`vp${idx}`)} className="sr-only">Option {idx + 1} price in pesos, {i.name}</label>
                                  <input id={fid(`vp${idx}`)} className="input tabular min-h-9 py-1.5 text-[0.9375rem]" inputMode="decimal" value={v.price}
                                    aria-invalid={Boolean(ve?.price)} onChange={(ev) => setVariant(i.id, idx, { price: ev.target.value })} />
                                  {ve?.price && <p className="mt-1 text-[0.8125rem] text-danger">{ve.price}</p>}
                                </div>
                                <label className="flex min-h-9 items-center gap-1.5 text-[0.8125rem]">
                                  <input type="checkbox" checked={v.is_active} onChange={(ev) => setVariant(i.id, idx, { is_active: ev.target.checked })} />
                                  Offered
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      </fieldset>
                    )}
                  </div>

                  <div className="space-y-2 text-[0.875rem]">
                    <p className="flex flex-wrap gap-1.5">
                      {i.price_approved
                        ? <span className="badge bg-[#e6efe3] text-success">Approved</span>
                        : <span className="badge bg-[#f8efdc] text-warning">Not approved</span>}
                      {!i.is_published && <span className="badge bg-cream text-warmgray">Hidden</span>}
                      {dirty && <span className="badge bg-cream text-espresso">Unsaved</span>}
                    </p>
                    {!i.price_approved && problem && <p className="text-warning">To approve: {problem.toLowerCase()}.</p>}
                    {flags.filter((f) => f !== "needs_price" && f !== "placeholder_options").length > 0 && (
                      <ul className="space-y-0.5 text-warmgray">
                        {flags.filter((f) => f !== "needs_price" && f !== "placeholder_options").map((f) => <li key={f}>{FLAG_LABEL[f]}</li>)}
                      </ul>
                    )}
                    {flags.includes("possible_group") && (
                      <p className="rounded-xs bg-cream px-3 py-2">
                        Customers can&apos;t order a whole category. Rename this to the item you sell, hide it, or approve it if it
                        really is one item with one price.
                      </p>
                    )}
                    <Link href={`/owner/menu/${i.id}`} className="link inline-block">Photo, options and more</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t hairline bg-[#f3ebdf] px-4 py-3 shadow-[0_-8px_24px_-16px_rgb(34_20_13/0.35)] sm:mx-0 sm:px-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="tabular text-[0.9375rem] text-warmgray">{selected.size} selected</span>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy || selected.size === 0} onClick={() => setConfirm("approve")}>
              Approve
            </button>
            <details ref={more} className="relative">
              <summary className="btn btn-quiet btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">More</summary>
              <div className="absolute bottom-full left-0 mb-2 flex w-56 flex-col gap-1 rounded-sm border hairline bg-ivory p-2 shadow-lg">
                <button type="button" className="btn btn-quiet btn-sm justify-start" disabled={busy || approvedSelected.length === 0}
                  onClick={() => { closeMore(); setConfirm("withdraw"); }}>
                  Withdraw approval
                </button>
                <button type="button" className="btn btn-quiet btn-sm justify-start" disabled={busy || selected.size === 0}
                  onClick={() => { closeMore(); runVisibility(false); }}>
                  Hide from menu
                </button>
                <button type="button" className="btn btn-quiet btn-sm justify-start" disabled={busy || selected.size === 0}
                  onClick={() => { closeMore(); runVisibility(true); }}>
                  Show on menu
                </button>
                <button type="button" className="btn btn-quiet btn-sm justify-start" disabled={busy || dirtyIds.length === 0}
                  onClick={() => { closeMore(); discard(); }}>
                  Discard unsaved changes
                </button>
              </div>
            </details>
          </div>
          <div className="flex items-center gap-2">
            {dirtyIds.length > 0 && <span className="tabular text-[0.9375rem] text-warmgray">{dirtyIds.length} unsaved</span>}
            <button type="button" className="btn btn-primary btn-sm" disabled={busy || dirtyIds.length === 0} onClick={saveAll}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      <dialog ref={dialog} className="order-dialog" onClose={() => setConfirm(null)} aria-labelledby="mr-confirm-title">
        <div className="order-dialog-panel">
          {confirm === "approve" ? (
            <>
              <h2 id="mr-confirm-title" className="text-[1.75rem] leading-tight">
                Approve {ready.length === 1 ? "1 item" : `${ready.length} items`}?
              </h2>
              <p className="mt-2 text-warmgray">
                Check these prices against what you charge today. Approved items that are shown on the menu can be ordered online
                at these prices.
              </p>
              {ready.length > 0 && (
                <ul className="mt-4 max-h-[40vh] divide-y divide-beige overflow-y-auto border-y hairline text-[0.9375rem]">
                  {ready.map(({ item }) => (
                    <li key={item.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                      <span className="font-medium">{item.name}{item.category_id && <span className="text-warmgray"> · {catName.get(item.category_id)}</span>}</span>
                      <span className="tabular">{priceSummary(item)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {blocked.length > 0 && (
                <div className="mt-4 text-[0.9375rem]">
                  <p className="font-medium text-warning">Not included ({blocked.length}):</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-warmgray">
                    {blocked.map(({ item, reason }) => <li key={item.id}>{item.name}: {reason}</li>)}
                  </ul>
                </div>
              )}
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)}>Cancel</button>
                <button type="button" className="btn btn-primary" disabled={busy || ready.length === 0} onClick={() => runApproval(ready.map((r) => r.item.id), true)}>
                  {busy ? "Approving…" : `Approve ${ready.length === 1 ? "1 item" : `${ready.length} items`}`}
                </button>
              </div>
            </>
          ) : confirm === "withdraw" ? (
            <>
              <h2 id="mr-confirm-title" className="text-[1.75rem] leading-tight">Withdraw approval?</h2>
              <p className="mt-2 text-warmgray">
                {approvedSelected.length === 1 ? "This item" : `These ${approvedSelected.length} items`} will show as &ldquo;Price to be
                confirmed&rdquo; and can&apos;t be ordered online until you approve again.
              </p>
              <ul className="mt-4 list-disc pl-5 text-[0.9375rem]">
                {approvedSelected.map((id) => <li key={id}>{byId.get(id)!.name}</li>)}
              </ul>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => setConfirm(null)}>Cancel</button>
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => runApproval(approvedSelected, false)}>
                  {busy ? "Saving…" : "Withdraw approval"}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
