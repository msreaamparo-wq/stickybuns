"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCategory, saveCategory } from "@/app/actions/owner";
import { ConfirmButton } from "@/components/confirm-dialog";
import type { Category } from "@/lib/types";

type Row = { id?: string; name: string; description: string; display_order: string; is_active: boolean };

function CategoryRow({ initial, count }: { initial: Row; count: number }) {
  const router = useRouter();
  const [row, setRow] = useState(initial);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const isNew = !initial.id;
  const save = () =>
    start(async () => {
      const res = await saveCategory({ ...row, display_order: row.display_order || "0" });
      setMsg(res.ok ? { ok: true, text: "Saved" } : { ok: false, text: res.error });
      if (res.ok) {
        if (isNew) setRow({ name: "", description: "", display_order: "0", is_active: true });
        router.refresh();
      }
    });
  return (
    <li className="grid gap-3 py-4 md:grid-cols-[1.2fr_1.6fr_6rem_auto_auto] md:items-end">
      <div>
        <label className="field-label text-[0.875rem]" htmlFor={`c-n-${initial.id ?? "new"}`}>Name</label>
        <input id={`c-n-${initial.id ?? "new"}`} className="input min-h-10 py-2" value={row.name} maxLength={80} onChange={(e) => setRow({ ...row, name: e.target.value })} placeholder={isNew ? "New category" : undefined} />
        {!isNew && <p className="field-hint">{count} item{count === 1 ? "" : "s"}</p>}
      </div>
      <div>
        <label className="field-label text-[0.875rem]" htmlFor={`c-d-${initial.id ?? "new"}`}>Description (optional)</label>
        <input id={`c-d-${initial.id ?? "new"}`} className="input min-h-10 py-2" value={row.description} maxLength={500} onChange={(e) => setRow({ ...row, description: e.target.value })} />
      </div>
      <div>
        <label className="field-label text-[0.875rem]" htmlFor={`c-o-${initial.id ?? "new"}`}>Order</label>
        <input id={`c-o-${initial.id ?? "new"}`} type="number" min="0" className="input tabular min-h-10 py-2" value={row.display_order} onChange={(e) => setRow({ ...row, display_order: e.target.value })} />
      </div>
      <label className="flex items-center gap-2 pb-2.5 text-[0.9375rem]">
        <input type="checkbox" checked={row.is_active} onChange={(e) => setRow({ ...row, is_active: e.target.checked })} /> Shown
      </label>
      <div className="flex items-center gap-2 pb-0.5">
        <button type="button" className="btn btn-primary btn-sm" disabled={pending || !row.name.trim()} onClick={save}>{isNew ? "Add" : "Save"}</button>
        {!isNew && (
          <ConfirmButton label="Delete" ariaLabel={`Delete ${initial.name}`} className="btn btn-quiet text-[0.875rem] text-danger" disabled={pending}
            title={`Delete the ${initial.name} category?`}
            body={count > 0 ? <>It still has {count} item{count === 1 ? "" : "s"}. Move them to another category first.</> : <>This can&apos;t be undone.</>}
            confirmLabel="Delete category"
            onConfirm={async () => { const res = await deleteCategory(initial.id!); if (!res.ok) return res.error; router.refresh(); }} />
        )}
      </div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`md:col-span-5 text-[0.875rem] ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
    </li>
  );
}

export function CategoryManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  return (
    <ul className="panel divide-y divide-beige px-5">
      {categories.map((c) => (
        <CategoryRow key={c.id} count={counts[c.id] ?? 0}
          initial={{ id: c.id, name: c.name, description: c.description ?? "", display_order: String(c.display_order), is_active: c.is_active }} />
      ))}
      <CategoryRow key="new" count={0} initial={{ name: "", description: "", display_order: String(categories.length + 1), is_active: true }} />
    </ul>
  );
}
