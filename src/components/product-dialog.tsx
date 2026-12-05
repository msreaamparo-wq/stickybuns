"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { MenuProduct } from "@/lib/types";
import { cart } from "@/lib/cart";
import { formatPeso, telHref } from "@/lib/format";
import { ProductImage } from "./photo";
import { artKindFor } from "./menu-art";
import { displayImage } from "@/lib/stock-photos";
import { QuantityStepper } from "./cart-view";
import { CloseIcon, PhoneIcon } from "./icons";

/** Larger view of one menu item, with its real options, quantity and an item note. */
export function ProductDialog({
  product,
  categoryName,
  phone,
  onClose,
}: {
  product: MenuProduct | null;
  categoryName?: string;
  phone?: string | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (product && !d.open) d.showModal();
    if (!product && d.open) d.close();
  }, [product]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handle = () => onClose();
    d.addEventListener("close", handle);
    return () => d.removeEventListener("close", handle);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="product-dialog-title"
      className="order-dialog product-dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      {product && <Details key={product.id} product={product} categoryName={categoryName} phone={phone} onDone={() => ref.current?.close()} />}
    </dialog>
  );
}

function Details({
  product,
  categoryName,
  phone,
  onDone,
}: {
  product: MenuProduct;
  categoryName?: string;
  phone?: string | null;
  onDone: () => void;
}) {
  const variants = product.variants ?? [];
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const noteId = useId();
  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = product.price_pending ? null : variant ? variant.price : product.base_price;
  const orderable = !product.price_pending && product.is_available && price !== null;
  const art = artKindFor(categoryName);
  const img = displayImage(product, categoryName);

  function add() {
    if (!orderable || price === null) return;
    cart.add({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      variantName: variant?.variant_name ?? null,
      unitPrice: price,
      imageUrl: img?.src ?? null,
      art,
      quantity: qty,
      instructions: note,
    });
    onDone();
  }

  return (
    <div className="grid md:grid-cols-[1fr_1.1fr]">
      <ProductImage src={img?.src ?? null} alt={img?.alt ?? product.name} art={art} sizes="(min-width: 768px) 380px, 92vw" className="aspect-[4/3] w-full rounded-none md:aspect-auto md:h-full md:min-h-[420px]" />
      <div className="flex flex-col p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            {categoryName && <p className="text-[0.875rem] text-warmgray">{categoryName}</p>}
            <h2 id="product-dialog-title" className="mt-1 text-[clamp(1.75rem,3.4vw,2.25rem)] leading-tight">
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="-mt-1 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xs transition-colors duration-200 hover:bg-cream"
            aria-label="Close"
          >
            <CloseIcon size={22} />
          </button>
        </div>

        <p className="tabular mt-3 text-lg">
          {product.price_pending ? <span className="font-medium text-warning">Price to be confirmed</span> : price !== null && formatPeso(price)}
        </p>
        {product.description && <p className="mt-4 leading-relaxed text-warmgray">{product.description}</p>}
        {img?.representative && <p className="mt-3 text-[0.8125rem] text-warmgray">Photo shows a similar drink or bake, not the café&apos;s own.</p>}
        {!product.price_pending && !product.is_available && <p className="mt-4 font-medium text-danger">Sold out today</p>}

        {!product.price_pending && variants.length > 1 && (
          <fieldset className="mt-6">
            <legend className="field-label">Choose an option</legend>
            <div className="flex flex-wrap gap-2">
              {variants.map((v) => (
                <label
                  key={v.id}
                  className={`cursor-pointer rounded-xs border px-4 py-2.5 text-[0.9375rem] transition-colors duration-200 ${
                    v.id === variantId ? "border-espresso bg-cream/60 font-medium" : "hairline hover:border-caramel-soft"
                  }`}
                >
                  <input type="radio" name="variant" value={v.id} checked={v.id === variantId} onChange={() => setVariantId(v.id)} className="sr-only" />
                  {v.variant_name} <span className="tabular text-warmgray">{formatPeso(v.price)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {orderable && (
          <>
            <div className="mt-6">
              <label htmlFor={noteId} className="field-label">
                Note for this item <span className="font-normal text-warmgray">(optional)</span>
              </label>
              <input
                id={noteId}
                className="input"
                maxLength={200}
                placeholder="Less sugar, extra hot"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="mt-6">
              <p className="field-label">Quantity</p>
              <QuantityStepper value={qty} min={1} onChange={(n) => setQty(Math.max(1, Math.min(50, n)))} label={product.name} />
            </div>
          </>
        )}

        <div className="mt-auto pt-8">
          {orderable && price !== null ? (
            <button type="button" className="btn btn-primary btn-lg w-full" onClick={add}>
              Add to cart · <span className="tabular">{formatPeso(price * qty)}</span>
            </button>
          ) : product.price_pending && phone ? (
            <>
              <a href={telHref(phone)} className="btn btn-primary btn-lg w-full tabular">
                <PhoneIcon size={16} /> Call {phone} to order
              </a>
              <p className="mt-3 text-[0.875rem] text-warmgray">
                The café is still confirming this item&apos;s price, so it can&apos;t be ordered online yet.
              </p>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-lg w-full" disabled>
              Sold out today
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
