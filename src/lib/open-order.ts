"use client";

/**
 * There is one place to see and place an order: the "Your order" panel on the menu page.
 * Links to the cart point at /menu#order; on the menu page itself they open the panel directly.
 */
export const ORDER_HREF = "/menu#order";
const EVENT = "sb:open-order";

export function openOrder() {
  window.dispatchEvent(new Event(EVENT));
}

export function onOpenOrder(handler: () => void) {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** Click handler for cart links: stays on the menu page and opens the panel when already there. */
export function handleOrderLink(e: React.MouseEvent, pathname: string) {
  if (pathname === "/menu") {
    e.preventDefault();
    openOrder();
  }
}
