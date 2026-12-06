"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteGalleryImage, saveGalleryImage } from "@/app/actions/owner";
import { ConfirmButton } from "@/components/confirm-dialog";
import type { GalleryImage } from "@/lib/types";
import { ImageUpload } from "./image-upload";

const CATS = [
  ["coffee", "Coffee"], ["croissants", "Croissants"], ["pastries", "Pastries"], ["cakes", "Cakes"],
  ["food", "Food presentation"], ["interior", "Café interior"], ["exterior", "Café exterior"],
] as const;
type Cat = (typeof CATS)[number][0];

function Editor({ img, onDone }: { img: Partial<GalleryImage>; onDone: () => void }) {
  const [url, setUrl] = useState<string | null>(img.image_url ?? null);
  const [path, setPath] = useState<string | null>(img.storage_path ?? null);
  const [caption, setCaption] = useState(img.caption ?? "");
  const [category, setCategory] = useState<Cat>((img.category as Cat) ?? "coffee");
  const [actual, setActual] = useState(img.is_actual_photo ?? true);
  const [published, setPublished] = useState(img.is_published ?? true);
  const [order, setOrder] = useState(String(img.display_order ?? 0));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-5 md:grid-cols-[220px_1fr]">
      <ImageUpload bucket="sb-gallery-photos" value={url} aspect="aspect-square" onChange={(u, p) => { setUrl(u); setPath(p); }} />
      <div className="space-y-4">
        <div>
          <label htmlFor={`g-cap-${img.id ?? "new"}`} className="field-label">Caption</label>
          <input id={`g-cap-${img.id ?? "new"}`} className="input" maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Almond croissants, fresh this morning" />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <div>
            <label htmlFor={`g-cat-${img.id ?? "new"}`} className="field-label">Category</label>
            <select id={`g-cat-${img.id ?? "new"}`} className="input" value={category} onChange={(e) => setCategory(e.target.value as Cat)}>
              {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`g-o-${img.id ?? "new"}`} className="field-label">Order</label>
            <input id={`g-o-${img.id ?? "new"}`} type="number" min="0" className="input tabular" value={order} onChange={(e) => setOrder(e.target.value)} />
          </div>
        </div>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" checked={actual} onChange={(e) => setActual(e.target.checked)} />
          <span><span className="font-medium">This is a real photo of Stickybuns</span><span className="block text-[0.875rem] text-warmgray">Untick for stock photos. They are labelled “Stock photo” on the website.</span></span>
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> <span className="font-medium">Show on the website</span>
        </label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={pending || !url}
            onClick={() => start(async () => {
              const res = await saveGalleryImage({ id: img.id, image_url: url!, storage_path: path, caption, category, is_actual_photo: actual, is_published: published, display_order: order || "0" });
              if (!res.ok) setError(res.error); else onDone();
            })}>
            {img.id ? "Save" : "Add to gallery"}
          </button>
          {img.id && (
            <ConfirmButton label="Delete photo" className="btn btn-danger btn-sm" disabled={pending}
              title={img.caption ? `Delete “${img.caption}”?` : "Delete this photo?"}
              body={<>The photo is removed from the gallery and from storage. This can&apos;t be undone.</>}
              confirmLabel="Delete photo"
              onConfirm={async () => { const res = await deleteGalleryImage(img.id!); if (!res.ok) return res.error; onDone(); }} />
          )}
        </div>
      </div>
    </div>
  );
}

export function GalleryManager({ images }: { images: GalleryImage[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(images.length ? null : "new");
  const done = () => { setEditing(null); router.refresh(); };
  return (
    <div className="space-y-8">
      {editing === "new" ? (
        <section className="panel p-5"><h2 className="mb-4 text-xl">Add a photo</h2><Editor img={{}} onDone={done} /></section>
      ) : (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing("new")}>Add a photo</button>
      )}
      {images.length === 0 ? (
        <div className="rounded-sm border border-dashed border-beige px-6 py-8 text-center">
          <p className="font-medium">No photos yet</p>
          <p className="mx-auto mt-1 max-w-md text-[0.9375rem] text-warmgray">Until you add some, the website shows clearly labelled stock photos.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img) => (
            <li key={img.id} className={`panel p-3 ${editing === img.id ? "sm:col-span-2 xl:col-span-3" : ""}`}>
              {editing === img.id ? (
                <Editor img={img} onDone={done} />
              ) : (
                <button type="button" className="block w-full text-left" onClick={() => setEditing(img.id)}>
                  <span className="relative block aspect-square overflow-hidden rounded-sm bg-cream">
                    <Image src={img.image_url} alt={img.caption ?? ""} fill sizes="(min-width: 1280px) 25vw, 45vw" className="object-cover" />
                  </span>
                  <span className="mt-2 block font-medium">{img.caption || "No caption"}</span>
                  <span className="block text-[0.8125rem] text-warmgray">
                    {CATS.find(([v]) => v === img.category)?.[1] ?? "Other"} · {img.is_published ? "Shown" : "Hidden"}{!img.is_actual_photo && " · Stock photo"}
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
