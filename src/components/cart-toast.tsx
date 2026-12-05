"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { onCartAdd, type CartAddEvent } from "@/lib/cart";
import { CheckIcon } from "./icons";
import { usePathname } from "next/navigation";
import { ORDER_HREF, handleOrderLink } from "@/lib/open-order";

/** Brief confirmation after something is added to the cart, with a link to the cart. */
export function CartToast() {
  const [last, setLast] = useState<CartAddEvent | null>(null);
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const off = onCartAdd((e) => {
      setLast(e);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setLast(null), 4000);
    });
    return () => {
      off();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:justify-end sm:px-6"
    >
      {last && (
        <div
          role="status"
          className="cart-toast pointer-events-auto flex max-w-md items-center gap-4 rounded-sm bg-espresso px-5 py-3.5 text-ivory shadow-[0_20px_50px_-20px_rgb(34_20_13/0.6)]"
        >
          <CheckIcon size={18} className="shrink-0 text-caramel-soft" />
          <p className="text-[0.9375rem]">
            Added <span className="tabular">{last.quantity}×</span> {last.name}
            {last.variantName ? ` (${last.variantName})` : ""}
          </p>
          <Link
            href={ORDER_HREF}
            onClick={(e) => handleOrderLink(e, pathname)}
            className="shrink-0 text-[0.9375rem] font-medium text-caramel-soft underline-offset-4 hover:underline"
          >
            View cart
          </Link>
        </div>
      )}
    </div>
  );
}
