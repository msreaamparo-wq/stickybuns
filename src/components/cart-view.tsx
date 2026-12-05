"use client";
import Link from "next/link";
import { cart, cartSubtotal, useCart, useOrderMethod } from "@/lib/cart";
import { formatPeso } from "@/lib/format";
import type { MenuProduct } from "@/lib/types";
import { ProductImage } from "./photo";
import type { ArtKind } from "./menu-art";
import { ProductCard } from "./product-card";
import { MinusIcon, PlusIcon, TrashIcon } from "./icons";

export function QuantityStepper({
  value,
  onChange,
  label,
  min = 0,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  /** Lowest allowed value. With 0 (the cart), going below 1 removes the item. */
  min?: number;
}) {
  return (
    <div
      className="inline-flex items-center rounded-xs border hairline"
      role="group"
      aria-label={`Quantity for ${label}`}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={min > 0 && value <= min}
        className="flex h-10 w-10 items-center justify-center transition-colors duration-200 hover:bg-cream disabled:opacity-40"
        aria-label={value === 1 && min === 0 ? `Remove ${label}` : `One less ${label}`}
      >
        <MinusIcon size={16} />
      </button>
      <span className="tabular w-8 text-center" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= 50}
        className="flex h-10 w-10 items-center justify-center transition-colors duration-200 hover:bg-cream disabled:opacity-40"
        aria-label={`One more ${label}`}
      >
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

export function CartView({
  serviceFee,
  deliveryFee = 0,
  suggestions = [],
}: {
  serviceFee: number;
  deliveryFee?: number;
  suggestions?: MenuProduct[];
}) {
  const items = useCart();
  const method = useOrderMethod();
  const subtotal = cartSubtotal(items);
  const deliveryCharge = method === "delivery" ? deliveryFee : 0;
  const inCart = new Set(items.map((l) => l.productId));
  const extras = suggestions.filter((p) => !inCart.has(p.id)).slice(0, 4);

  if (items.length === 0) {
    return (
      <div className="border-y hairline py-20 text-center">
        <p className="display text-3xl">Your cart is empty</p>
        <p className="mt-3 text-warmgray">
          Add drinks and pastries from the menu.
        </p>
        <Link href="/menu" className="btn btn-primary mt-8">
          Browse the menu
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <ul className="divide-y divide-beige border-y hairline">
          {items.map((l) => (
            <li
              key={l.key}
              className="grid grid-cols-[72px_1fr] gap-4 py-6 sm:grid-cols-[96px_1fr]"
            >
              <ProductImage
                art={(l.art as ArtKind | undefined) ?? "coffee"}
                src={l.imageUrl}
                alt={l.name}
                sizes="96px"
                className="aspect-square"
              />
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">{l.name}</p>
                    {l.variantName && (
                      <p className="text-[0.9375rem] text-warmgray">
                        {l.variantName}
                      </p>
                    )}
                    <p className="tabular mt-0.5 text-[0.9375rem] text-warmgray">
                      {formatPeso(l.unitPrice)} each
                    </p>
                  </div>
                  <p className="tabular font-medium">
                    {formatPeso(l.unitPrice * l.quantity)}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <QuantityStepper
                    value={l.quantity}
                    onChange={(n) => cart.setQuantity(l.key, n)}
                    label={l.name}
                  />
                  <button
                    type="button"
                    onClick={() => cart.remove(l.key)}
                    className="btn btn-quiet inline-flex items-center gap-1.5 text-[0.9375rem]"
                  >
                    <TrashIcon size={16} /> Remove
                  </button>
                </div>
                <div className="mt-4">
                  <label
                    htmlFor={`note-${l.key}`}
                    className="text-[0.8125rem] text-warmgray"
                  >
                    Note for this item (optional)
                  </label>
                  <input
                    id={`note-${l.key}`}
                    className="input mt-1 min-h-10 py-2 text-[0.9375rem]"
                    placeholder="Less sugar, extra hot"
                    maxLength={200}
                    value={l.instructions}
                    onChange={(e) =>
                      cart.setInstructions(l.key, e.target.value)
                    }
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside
          className="panel h-fit p-6 lg:sticky lg:top-28"
          aria-label="Order summary"
        >
          <h2 className="text-2xl">Summary</h2>
          <dl className="mt-5 space-y-2 text-[0.9375rem]">
            <div className="flex justify-between">
              <dt className="text-warmgray">Subtotal</dt>
              <dd className="tabular">{formatPeso(subtotal)}</dd>
            </div>
            {serviceFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-warmgray">Service fee</dt>
                <dd className="tabular">{formatPeso(serviceFee)}</dd>
              </div>
            )}
            {deliveryCharge > 0 && (
              <div className="flex justify-between">
                <dt className="text-warmgray">Delivery fee</dt>
                <dd className="tabular">{formatPeso(deliveryCharge)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t hairline pt-3 text-lg font-semibold">
              <dt>Estimated total</dt>
              <dd className="tabular">{formatPeso(subtotal + serviceFee + deliveryCharge)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[0.8125rem] text-warmgray">
            The café confirms the final total from current menu prices when you
            place the order.
          </p>
          <Link href="/checkout" className="btn btn-primary mt-6 w-full">
            Continue to checkout
          </Link>
          <Link href="/menu" className="btn btn-secondary mt-3 w-full">
            Add more items
          </Link>
        </aside>
      </div>
      {extras.length > 0 && (
        <section aria-labelledby="add-more" className="mt-20">
          <h2 id="add-more" className="text-[2rem] leading-tight">
            Add something to go with it
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {extras.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
