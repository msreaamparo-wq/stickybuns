"use client";
import Link from "next/link";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { formatPeso } from "@/lib/format";
import { QuantityStepper } from "./cart-view";

/**
 * "Your order" beside the menu: what's been added so far, with quantities that can be changed
 * on the spot. A side panel on wide screens; a bar at the bottom of the screen on phones.
 */
export function OrderPanel() {
  const items = useCart();
  const count = cartCount(items);
  const subtotal = cartSubtotal(items);
  return (
    <>
      <aside aria-labelledby="your-order" className="panel sticky top-[150px] hidden max-h-[calc(100dvh-170px)] flex-col p-5 lg:flex">
        <h2 id="your-order" className="text-[1.5rem] leading-tight">Your order</h2>
        {count === 0 ? (
          <p className="mt-6 border-t hairline pt-6 text-center text-[0.9375rem] text-warmgray">
            Nothing added yet. Tap <span className="font-medium text-espresso">Add to cart</span> on anything you&apos;d like.
          </p>
        ) : (
          <>
            <ul className="mt-4 -mr-2 flex-1 divide-y divide-beige overflow-y-auto border-y hairline pr-2">
              {items.map((l) => (
                <li key={l.key} className="py-3">
                  <div className="flex justify-between gap-3 text-[0.9375rem]">
                    <span>
                      <span className="font-medium">{l.name}</span>
                      {l.variantName && <span className="text-warmgray"> · {l.variantName}</span>}
                    </span>
                    <span className="tabular shrink-0">{formatPeso(l.unitPrice * l.quantity)}</span>
                  </div>
                  <div className="mt-2">
                    <QuantityStepper value={l.quantity} onChange={(q) => cart.setQuantity(l.key, q)} label={l.name} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="tabular mt-4 flex justify-between font-semibold">
              <span>Subtotal</span>
              <span>{formatPeso(subtotal)}</span>
            </p>
            <Link href="/checkout" className="btn btn-primary mt-4 w-full">Checkout</Link>
            <Link href="/cart" className="btn btn-quiet mt-1 w-full">Review cart and notes</Link>
          </>
        )}
      </aside>

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t hairline bg-ivory px-4 py-3 shadow-[0_-8px_24px_-16px_rgb(34_20_13/0.4)] lg:hidden">
          <Link href="/cart" className="btn btn-primary w-full justify-between">
            <span>Your order · {count} item{count === 1 ? "" : "s"}</span>
            <span className="tabular">{formatPeso(subtotal)}</span>
          </Link>
        </div>
      )}
    </>
  );
}
