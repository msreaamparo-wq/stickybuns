"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { deleteCategory, reorderCategories, saveCategory } from "@/app/actions/owner";
import { ConfirmButton } from "@/components/confirm-dialog";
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

function Arrow({ up }: { up?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
    </svg>
  );
}

export function CategoryManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const router = useRouter();
  const [order, setOrder] = useState(categories.map((c) => c.id));
  const [editing, setEditing] = useState<string | "new" | null>(categories.length ? null : "new");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const byId = new Map(categories.map((c) => [c.id, c]));
  const rows = order.map((id) => byId.get(id)).filter((c): c is Category => !!c);

  const move = (i: number, dir: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    const before = order;
    setOrder(next);
    start(async () => {
      setError(null);
      const res = await reorderCategories(next);
      if (!res.ok) { setOrder(before); setError(res.error); }
      router.refresh();
    });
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
        <p className="text-[0.9375rem] text-warmgray">Use the arrows to set the order on the website menu.</p>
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

      {rows.length === 0 ? (
        <div className="rounded-sm border border-dashed border-beige p-10 text-center">
          <p className="font-medium">No categories yet</p>
          <p className="mt-1 text-[0.9375rem] text-warmgray">Add one, such as Coffee or Pastries, to group the menu on the website.</p>
        </div>
      ) : (
        <ol className="panel divide-y divide-beige" aria-label="Categories in menu order">
          {rows.map((c, i) => {
            const count = counts[c.id] ?? 0;
            return (
              <li key={c.id} className="px-3 py-2.5 sm:px-4">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 md:grid-cols-[auto_minmax(0,1fr)_7rem_9rem_auto]">
                  <div className="flex" role="group" aria-label={`Move ${c.name}`}>
                    <button type="button" className="grid size-11 place-items-center rounded-full text-warmgray hover:bg-cream hover:text-espresso disabled:opacity-30"
                      aria-label={`Move ${c.name} up`} disabled={pending || i === 0} onClick={() => move(i, -1)}><Arrow up /></button>
                    <button type="button" className="grid size-11 place-items-center rounded-full text-warmgray hover:bg-cream hover:text-espresso disabled:opacity-30"
                      aria-label={`Move ${c.name} down`} disabled={pending || i === rows.length - 1} onClick={() => move(i, 1)}><Arrow /></button>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-[0.875rem] text-warmgray">{c.description || "No description"}</p>
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center justify-between gap-x-3 md:contents">
                  <Link href="/owner/menu" className="inline-flex min-h-11 items-center text-[0.875rem] text-warmgray hover:text-espresso">
                    <span className="tabular">{count}</span> item{count === 1 ? "" : "s"}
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
