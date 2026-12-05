"use client";
import { useEffect, useId, useRef, useState } from "react";
import { cart } from "@/lib/cart";
import { formatPeso } from "@/lib/format";
import type { MenuProduct } from "@/lib/types";
import { CheckIcon, PlusIcon } from "./icons";

export function AddToCart({
  product,
  compact = false,
  art,
  imageUrl,
}: {
  product: MenuProduct;
  compact?: boolean;
  art?: string;
  /** The picture to show in the cart: the item's own photo or its representative one. */
  imageUrl?: string | null;
}) {
  const variants = product.variants ?? [];
  const [variantId, setVariantId] = useState<string>(variants[0]?.id ?? "");
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectId = useId();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = variant ? variant.price : product.base_price;
  const unavailable = !product.is_available || price === null || Boolean(product.price_pending);

  function add() {
    if (unavailable || price === null) return;
    cart.add({
      productId: product.id,
      variantId: variant?.id ?? null,
      name: product.name,
      variantName: variant?.variant_name ?? null,
      unitPrice: price,
      imageUrl: imageUrl ?? product.image_url,
      art,
    });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className={`flex ${compact ? "flex-col gap-3" : "flex-wrap items-end gap-3"}`}>
      {variants.length > 1 && (
        <div className="min-w-0 flex-1">
          <label htmlFor={selectId} className="sr-only">
            Option for {product.name}
          </label>
          <select id={selectId} className="input min-h-10 py-2 text-[0.9375rem]" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.variant_name} · {formatPeso(v.price)}
              </option>
            ))}
          </select>
        </div>
      )}
      <button
        type="button"
        onClick={add}
        disabled={unavailable}
        className={`btn btn-sm ${added ? "btn-secondary" : "btn-primary"} ${compact ? "add-btn w-full" : ""}`}
        aria-live="polite"
      >
        {unavailable ? (
          "Unavailable"
        ) : added ? (
          <>
            <CheckIcon size={16} /> Added
          </>
        ) : (
          <>
            <PlusIcon size={16} className="hidden sm:inline" /> Add to cart
          </>
        )}
      </button>
    </div>
  );
}
