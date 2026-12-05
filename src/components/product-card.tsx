"use client";
import type { MenuProduct } from "@/lib/types";
import { formatPeso, telHref } from "@/lib/format";
import { lowestPrice } from "@/lib/menu";
import { displayImage } from "@/lib/stock-photos";
import { ProductImage } from "./photo";
import { AddToCart } from "./add-to-cart";
import { artKindFor } from "./menu-art";
import { PhoneIcon } from "./icons";

export function ProductCard({
  product,
  categoryName,
  phone,
  onOpen,
  showCategory = true,
}: {
  product: MenuProduct;
  categoryName?: string;
  /** Hide the category label when the card already sits under its category heading. */
  showCategory?: boolean;
  phone?: string | null;
  /** Opens the product details. Without it the card has no details view. */
  onOpen?: (p: MenuProduct) => void;
}) {
  const from = lowestPrice(product);
  const hasOptions = (product.variants?.length ?? 0) > 1;
  const pending = Boolean(product.price_pending);
  const art = artKindFor(categoryName);
  const img = displayImage(product, categoryName);
  const image = (
    <ProductImage
      src={img?.src ?? null}
      alt={img?.alt ?? product.name}
      art={art}
      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 90vw"
      className="aspect-square w-full"
    />
  );

  return (
    <article className="product-card zoom-host card-lift relative flex h-full flex-col rounded-sm bg-[#fffdf9] p-3 pb-4">
      {onOpen ? (
        <button type="button" onClick={() => onOpen(product)} className="block w-full rounded-sm text-left" aria-label={`${product.name}, see details`}>
          {image}
        </button>
      ) : (
        image
      )}
      <div className="flex flex-1 flex-col px-1 pt-4">
        {((showCategory && categoryName) || product.is_featured) && (
          <p className="text-[0.8125rem] text-warmgray">
            {product.is_featured && <span className="font-semibold text-caramel">Best seller</span>}
            {product.is_featured && showCategory && categoryName && <span aria-hidden="true">, </span>}
            {showCategory && categoryName && <span>{categoryName}</span>}
          </p>
        )}
        <div className="mt-0.5 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <h3 className="font-semibold leading-snug">
            {onOpen ? (
              <button type="button" onClick={() => onOpen(product)} className="text-left transition-colors duration-200 hover:text-caramel">
                {product.name}
              </button>
            ) : (
              product.name
            )}
          </h3>
          {!pending && from !== null && (
            <p className="tabular text-[0.9375rem] sm:shrink-0">
              {hasOptions && <span className="text-warmgray">from </span>}
              {formatPeso(from)}
            </p>
          )}
        </div>
        {product.description && <p className="mt-1.5 line-clamp-2 text-[0.9375rem] leading-relaxed text-warmgray">{product.description}</p>}
        {pending ? (
          <p className="mt-2 text-[0.875rem] font-medium text-warning">Price to be confirmed</p>
        ) : (
          !product.is_available && <p className="mt-2 text-[0.8125rem] font-medium text-danger">Sold out today</p>
        )}
        <div className="mt-auto pt-4">
          {pending ? (
            phone ? (
              <a href={telHref(phone)} className="btn btn-secondary btn-sm w-full">
                <PhoneIcon size={15} className="hidden sm:inline" /> Call to order
              </a>
            ) : null
          ) : hasOptions && onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(product)}
              disabled={!product.is_available}
              className="add-btn btn btn-primary btn-sm w-full"
            >
              {product.is_available ? "Choose options" : "Unavailable"}
            </button>
          ) : (
            <AddToCart product={product} compact art={art} imageUrl={img?.src ?? null} />
          )}
        </div>
      </div>
    </article>
  );
}
