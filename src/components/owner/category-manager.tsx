"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { deleteCategory, reorderCategories, saveCategory } from "@/app/actions/owner";
import { ConfirmButton } from "@/components/confirm-dialog";
import { MenuArt, artKindFor } from "@/components/menu-art";
import type { Category } from "@/lib/types";

type Draft = { id?: string; name: string; description: string; display_order: number; is_active: boolean };

/** Name and description form, used both for editing a category and for adding one. */
function CategoryEditor({ initial, onDone }: { initial: Draft; onDone: () => void }) {
  const router = useRouter();
  const id = useId();
  const [d, setD] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isNew = !initial.id;
  return (
    <form
      className="grid gap-3 rounded-sm bg-cream/60 p-4 md:grid-cols-[1fr_1.6fr_auto] md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const res = await saveCategory({ ...d, display_order: String(d.display_order) });
          if (!res.ok) return setError(res.error);
          router.refresh();
          onDone();
        });
      }}
    >
      <div>
        <label htmlFor={`${id}-n`} className="field-label text-[0.875rem]">Name</label>
        <input id={`${id}-n`} className="input min-h-11 py-2" value={d.name} maxLength={80} required autoFocus
          onChange={(e) => setD({ ...d, name: e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${id}-d`} className="field-label text-[0.875rem]">Description <span className="font-normal text-warmgray">(optional)</span></label>
        <input id={`${id}-d`} className="input min-h-11 py-2" value={d.description} maxLength={500}
          onChange={(e) => setD({ ...d, description: e.target.value })} />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary min-h-11" disabled={pending || !d.name.trim()}>
          {pending ? "Saving…" : isNew ? "Add category" : "Save"}
        </button>
        <button type="button" className="btn btn-quiet min-h-11" onClick={onDone} disabled={pending}>Cancel</button>
      </div>
      {error && <p role="alert" className="text-[0.875rem] text-danger md:col-span-3">{error}</p>}
    </form>
  );
}

function GripIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" />
      <circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
    </svg>
  );
}

type Pic = { name: string; image_url: string | null };

/** The category's items as small overlapping pictures: uploaded photos, or the category drawing. */
function Pictures({ category, pics }: { category: string; pics: Pic[] }) {
  const shown = pics.slice(0, 4);
  const more = pics.length - shown.length;
  if (!pics.length) {
    return (
      <span className="grid size-11 shrink-0 place-items-center rounded-xs bg-cream text-caramel" title="No items yet">
        <MenuArt kind={artKindFor(category)} className="size-8" />
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center" aria-hidden="true">
      {shown.map((p, i) => (
        <span key={`${p.name}-${i}`} title={p.name}
          className={`size-9 place-items-center overflow-hidden rounded-xs border-2 border-[#fffdf9] bg-cream text-caramel sm:size-11 ${i ? "-ml-5 sm:-ml-4" : ""} ${i >= 2 ? "hidden sm:grid" : "grid"}`}
          style={{ zIndex: shown.length - i }}>
          {p.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image_url} alt="" className="size-full object-cover" />
          ) : (
            <MenuArt kind={artKindFor(category)} className="size-6 sm:size-7" />
          )}
        </span>
      ))}
      {pics.length > 2 && <span className="-ml-2 rounded-full bg-cream px-1.5 text-[0.75rem] font-medium text-warmgray tabular sm:hidden">+{pics.length - 2}</span>}
      {more > 0 && <span className="-ml-2 hidden rounded-full bg-cream px-1.5 text-[0.75rem] font-medium text-warmgray tabular sm:inline">+{more}</span>}
    </span>
  );
}

export function CategoryManager({ categories, counts, pictures = {} }: { categories: Category[]; counts: Record<string, number>; pictures?: Record<string, Pic[]> }) {
  const router = useRouter();
  const [order, setOrder] = useState(categories.map((c) => c.id));
  const [editing, setEditing] = useState<string | "new" | null>(categories.length ? null : "new");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byId = new Map(categories.map((c) => [c.id, c]));
  const rows = order.map((id) => byId.get(id)).filter((c): c is Category => !!c);

  const listRef = useRef<HTMLOListElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const startOrder = useRef<string[]>(order);

  const save = (next: string[], before: string[]) => {
    if (next.join() === before.join()) return;
    start(async () => {
      setError(null);
      const res = await reorderCategories(next);
      if (!res.ok) { setOrder(before); setError(res.error); }
      router.refresh();
    });
  };
  const moveTo = (list: string[], id: string, to: number) => {
    const from = list.indexOf(id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    next.splice(from, 1);
    next.splice(to, 0, id);
    return next;
  };
  const say = (list: string[], id: string) =>
    setAnnounce(`${byId.get(id)?.name} moved to position ${list.indexOf(id) + 1} of ${list.length}.`);

  // Drag with a mouse, finger or pen: the row follows the pointer and the list re-orders as it passes other rows.
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (pending || e.button > 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    startOrder.current = order;
    setDragId(id);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (dragId !== id || !listRef.current) return;
    const rows = [...listRef.current.querySelectorAll<HTMLElement>("[data-cat]")];
    let to = rows.length - 1;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) { to = i; break; }
    }
    setOrder((cur) => moveTo(cur, id, to));
  };
  const onPointerUp = (id: string) => {
    if (dragId !== id) return;
    setDragId(null);
    say(order, id);
    save(order, startOrder.current);
  };
  // Keyboard: focus the grip and use the arrow keys.
  const onKeyDown = (e: React.KeyboardEvent, id: string) => {
    const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!d || pending) return;
    e.preventDefault();
    const next = moveTo(order, id, order.indexOf(id) + d);
    if (next === order) return;
    const before = order;
    setOrder(next);
    say(next, id);
    save(next, before);
  };
  const setShown = (c: Category, shown: boolean) =>
    start(async () => {
      setError(null);
      const res = await saveCategory({ id: c.id, name: c.name, description: c.description ?? "", display_order: String(c.display_order), is_active: shown });
      if (!res.ok) setError(res.error);
      router.refresh();
    });

  return (
    <div className="max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.9375rem] text-warmgray">Drag <span aria-hidden="true">⋮⋮</span> to set the order on the website menu.</p>
        {editing !== "new" && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing("new")}>Add category</button>
        )}
      </div>
      {editing === "new" && (
        <div className="mb-4">
          <CategoryEditor initial={{ name: "", description: "", display_order: rows.length + 1, is_active: true }} onDone={() => setEditing(null)} />
        </div>
      )}
      {error && <p role="alert" className="mb-3 text-[0.9375rem] text-danger">{error}</p>}
      <p className="sr-only" aria-live="polite">{announce}</p>

      {rows.length === 0 ? (
        <div className="rounded-sm border border-dashed border-beige p-10 text-center">
          <p className="font-medium">No categories yet</p>
          <p className="mt-1 text-[0.9375rem] text-warmgray">Add one, such as Coffee or Pastries, to group the menu on the website.</p>
        </div>
      ) : (
        <ol ref={listRef} className="panel divide-y divide-beige" aria-label="Categories in menu order">
          {rows.map((c, i) => {
            const count = counts[c.id] ?? 0;
            return (
              <li key={c.id} data-cat={c.id} className={`px-3 py-2.5 transition-[background-color,box-shadow] duration-150 sm:px-4 ${dragId === c.id ? "relative z-10 bg-[#fffaf2] shadow-[0_10px_24px_-12px_rgba(58,36,25,0.45)]" : ""}`}>
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 md:grid-cols-[auto_minmax(0,1fr)_7rem_9rem_auto]">
                  <button type="button" disabled={pending && dragId !== c.id}
                    aria-label={`Reorder ${c.name}, position ${i + 1} of ${rows.length}. Drag, or use the up and down arrow keys.`}
                    onPointerDown={(e) => onPointerDown(e, c.id)} onPointerMove={(e) => onPointerMove(e, c.id)}
                    onPointerUp={() => onPointerUp(c.id)} onPointerCancel={() => onPointerUp(c.id)} onKeyDown={(e) => onKeyDown(e, c.id)}
                    className={`grid size-11 touch-none place-items-center rounded-full text-[#b6a58c] hover:bg-cream hover:text-espresso disabled:opacity-40 ${dragId === c.id ? "cursor-grabbing text-espresso" : "cursor-grab"}`}>
                    <GripIcon />
                  </button>
                  <div className="flex min-w-0 items-center gap-3">
                  <Pictures category={c.name} pics={pictures[c.id] ?? []} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-[0.875rem] text-warmgray">{c.description || "No description"}</p>
                  </div>
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center justify-between gap-x-3 md:contents">
                  <Link href="/owner/menu" className="inline-flex min-h-11 items-center text-[0.875rem] text-warmgray hover:text-espresso">
                    <span className="tabular">{`${count} item${count === 1 ? "" : "s"}`}</span>
                  </Link>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-[0.875rem] font-medium md:col-start-auto">
                    <input type="checkbox" role="switch" className="peer sr-only" checked={c.is_active} disabled={pending}
                      onChange={(e) => setShown(c, e.target.checked)} aria-label={`Show ${c.name} on the website`} />
                    <span aria-hidden="true" className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-caramel ${c.is_active ? "justify-end bg-success" : "justify-start bg-beige"}`}>
                      <span className="block size-5 rounded-full bg-white shadow-sm" />
                    </span>
                    <span className={c.is_active ? "text-success" : "text-warmgray"}>{c.is_active ? "Shown" : "Hidden"}</span>
                  </label>
                  <div className="flex justify-end gap-1">
                    <button type="button" className="btn btn-secondary btn-sm min-h-11" aria-expanded={editing === c.id}
                      onClick={() => setEditing(editing === c.id ? null : c.id)}>Edit<span className="sr-only"> {c.name}</span></button>
                    <ConfirmButton label="Delete" ariaLabel={`Delete ${c.name}`} className="btn btn-quiet min-h-11 text-[0.875rem] text-danger" disabled={pending}
                      title={`Delete the ${c.name} category?`}
                      body={count > 0 ? <>It still has {count} item{count === 1 ? "" : "s"}. Move them to another category first, or hide the category instead.</> : <>This can&apos;t be undone.</>}
                      confirmLabel="Delete category"
                      onConfirm={async () => { const res = await deleteCategory(c.id); if (!res.ok) return res.error; router.refresh(); }} />
                  </div>
                  </div>
                </div>
                {editing === c.id && (
                  <div className="mt-3">
                    <CategoryEditor initial={{ id: c.id, name: c.name, description: c.description ?? "", display_order: c.display_order, is_active: c.is_active }} onDone={() => setEditing(null)} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
