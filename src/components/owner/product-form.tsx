"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { archiveProduct, saveProduct, type ProductInput } from "@/app/actions/owner";
import type { Category, Product } from "@/lib/types";
import { ImageUpload } from "./image-upload";
import { ConfirmButton } from "@/components/confirm-dialog";
import { PlusIcon, TrashIcon } from "../icons";

type Opt = { id?: string; variant_name: string; price: string; is_active: boolean };

export function ProductForm({
  product,
  categories,
  prefill,
}: {
  product: Product | null;
  categories: Category[];
  /** Starting values for a new item (from a "Start a draft" link). Nothing is saved until Save. */
  prefill?: { name?: string; categoryId?: string };
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(product?.name ?? prefill?.name ?? "");
  const [categoryId, setCategoryId] = useState<string>(product?.category_id ?? prefill?.categoryId ?? categories[0]?.id ?? "");
  const [menuGroup, setMenuGroup] = useState(product?.menu_group ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [basePrice, setBasePrice] = useState(product?.base_price === null || product?.base_price === undefined ? "" : String(product.base_price));
  const [image, setImage] = useState<string | null>(product?.image_url ?? null);
  const [available, setAvailable] = useState(product?.is_available ?? true);
  const [featured, setFeatured] = useState(product?.is_featured ?? false);
  const [approved, setApproved] = useState(product?.price_approved ?? false);
  const [published, setPublished] = useState(product?.is_published ?? false);
  const [order, setOrder] = useState(String(product?.display_order ?? 0));
  const [opts, setOpts] = useState<Opt[]>(
    (product?.variants ?? []).map((v) => ({ id: v.id, variant_name: v.variant_name, price: String(v.price), is_active: v.is_active })),
  );
  const usesOptions = opts.length > 0;

  function save() {
    setError(null);
    setSaved(false);
    const payload: ProductInput = {
      id: product?.id,
      name,
      category_id: categoryId || null,
      description,
      menu_group: menuGroup,
      base_price: usesOptions ? "" : basePrice,
      image_url: image,
      is_available: available,
      is_featured: featured,
      is_published: published,
      price_approved: approved,
      display_order: order,
      variants: opts.map((o) => ({ id: o.id, variant_name: o.variant_name, price: o.price, is_active: o.is_active })),
    };
    start(async () => {
      const res = await saveProduct(payload);
      if (!res.ok) return setError(res.error);
      setSaved(true);
      if (!product) router.replace(`/owner/menu/${res.data!.id}`);
      else router.refresh();
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid gap-10 xl:grid-cols-[1.4fr_1fr]"
    >
      <div className="space-y-6">
        {product?.verification_note && !product.price_approved && (
          <p className="rounded-xs border border-warning/30 bg-[#f8efdc] px-4 py-3 text-[0.9375rem] text-warning">
            Draft note: {product.verification_note}
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-[1.5fr_1fr]">
          <div>
            <label htmlFor="p-name" className="field-label">Name</label>
            <input id="p-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          </div>
          <div>
            <label htmlFor="p-cat" className="field-label">Category</label>
            <select id="p-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="max-w-md">
          <label htmlFor="p-group" className="field-label">
            Group within the category <span className="font-normal text-warmgray">(optional)</span>
          </label>
          <input id="p-group" className="input" value={menuGroup} onChange={(e) => setMenuGroup(e.target.value)} maxLength={40} aria-describedby="p-group-hint" />
          <p id="p-group-hint" className="mt-1 text-[0.875rem] text-warmgray">
            For example &ldquo;Iced&rdquo; or &ldquo;Matcha&rdquo;. The menu shows group headings once a category has two or more groups.
          </p>
        </div>
        <div>
          <label htmlFor="p-desc" className="field-label">Description <span className="font-normal text-warmgray">(optional)</span></label>
          <textarea id="p-desc" className="input" rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <fieldset className="panel p-5">
          <legend className="px-1 font-semibold">Price</legend>
          {!usesOptions ? (
            <div className="max-w-48">
              <label htmlFor="p-price" className="field-label">Price (₱)</label>
              <input id="p-price" type="number" min="0" step="0.01" inputMode="decimal" className="input tabular" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
            </div>
          ) : (
            <p className="text-[0.9375rem] text-warmgray">This item is priced by option.</p>
          )}
          <div className="mt-5">
            <p className="field-label">Options <span className="font-normal text-warmgray">(sizes or hot/iced, each with its own price)</span></p>
            <ul className="space-y-2">
              {opts.map((o, i) => (
                <li key={o.id ?? `new-${i}`} className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`o-n-${i}`}>Option name</label>
                  <input id={`o-n-${i}`} className="input min-h-10 max-w-48 py-2" placeholder="Iced, 16 oz" value={o.variant_name}
                    onChange={(e) => setOpts(opts.map((x, j) => (j === i ? { ...x, variant_name: e.target.value } : x)))} />
                  <label className="sr-only" htmlFor={`o-p-${i}`}>Option price</label>
                  <input id={`o-p-${i}`} type="number" min="0" step="0.01" className="input tabular min-h-10 max-w-32 py-2" placeholder="₱" value={o.price}
                    onChange={(e) => setOpts(opts.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                  <label className="flex items-center gap-2 text-[0.875rem]">
                    <input type="checkbox" checked={o.is_active} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? { ...x, is_active: e.target.checked } : x)))} />
                    Offered
                  </label>
                  {o.id ? (
                    <ConfirmButton label={<TrashIcon size={16} />} ariaLabel={`Remove option ${o.variant_name || i + 1}`} className="btn btn-quiet text-danger"
                      title={`Remove the “${o.variant_name || `option ${i + 1}`}” option?`}
                      body={<>Customers can no longer pick it. It is removed when you save this item. Past orders keep their details.</>}
                      confirmLabel="Remove option"
                      onConfirm={async () => { setOpts((cur) => cur.filter((_, j) => j !== i)); }} />
                  ) : (
                    <button type="button" className="btn btn-quiet text-danger" aria-label={`Remove option ${o.variant_name || i + 1}`} onClick={() => setOpts(opts.filter((_, j) => j !== i))}>
                      <TrashIcon size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={() => setOpts([...opts, { variant_name: "", price: "", is_active: true }])} disabled={opts.length >= 12}>
              <PlusIcon size={16} /> Add option
            </button>
            {opts.some((o) => o.variant_name.startsWith("Option ")) && (
              <p className="field-hint">Rename the placeholder options (Option 1, Option 2) to what customers order, like Hot and Iced.</p>
            )}
          </div>
        </fieldset>

        <fieldset className="panel space-y-3 p-5">
          <legend className="px-1 font-semibold">On the website</legend>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
            <span><span className="font-medium">Price approved</span><span className="block text-[0.875rem] text-warmgray">I checked these prices against the café&apos;s current menu.</span></span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            <span><span className="font-medium">Show on the menu</span><span className="block text-[0.875rem] text-warmgray">{approved ? "Customers can see and order it." : "Shown as \u201cPrice to be confirmed\u201d and can't be ordered until you approve the price."}</span></span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
            <span><span className="font-medium">Available today</span><span className="block text-[0.875rem] text-warmgray">Turn off when sold out. The item stays on the menu.</span></span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
            <span><span className="font-medium">Best seller</span><span className="block text-[0.875rem] text-warmgray">Labelled on the menu and shown first on the homepage and menu. Tick only items that really sell the most.</span></span>
          </label>
          <div className="max-w-32 pt-2">
            <label htmlFor="p-order" className="field-label">Sort order</label>
            <input id="p-order" type="number" min="0" className="input tabular" value={order} onChange={(e) => setOrder(e.target.value)} />
          </div>
        </fieldset>

        {error && <p role="alert" className="text-danger">{error}</p>}
        {saved && <p role="status" className="text-success">Saved. The website now shows these changes.</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : product ? "Save changes" : "Create item"}</button>
          {product && (
            <button
              type="button"
              className="btn btn-danger"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await archiveProduct(product.id, !product.archived_at);
                  if (!res.ok) setError(res.error);
                  else router.refresh();
                })
              }
            >
              {product.archived_at ? "Restore item" : "Archive item"}
            </button>
          )}
        </div>
      </div>
      <div>
        <ImageUpload bucket="sb-product-photos" value={image} onChange={(url) => setImage(url)} label="Product photo" />
      </div>
    </form>
  );
}
