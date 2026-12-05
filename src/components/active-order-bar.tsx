"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getLatestRecentOrder,
  trackingPath,
  type RecentOrder,
} from "@/lib/recent-orders";

/**
 * A slim bar under the header that brings a customer back to the order they placed from this
 * browser, so refreshing or leaving the tracking page never loses it. Hidden on the tracking page.
 */
export function ActiveOrderBar() {
  const pathname = usePathname();
  const [order, setOrder] = useState<RecentOrder | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only storage
    setOrder(getLatestRecentOrder(12));
  }, [pathname]);

  if (!order || pathname.startsWith("/order-tracking")) return null;
  const link = (
    <Link
      href={trackingPath(order.orderNumber, order.token)}
      className="link shrink-0 font-medium"
    >
      Track your order
    </Link>
  );
  // The home hero sits under the header, so there the bar floats at the bottom of the screen.
  if (pathname === "/") {
    return (
      <div className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-md items-center justify-between gap-4 rounded-sm border border-beige bg-ivory px-4 py-3 text-[0.9375rem] shadow-lg">
        <p className="min-w-0 truncate">
          <span className="hidden sm:inline">Your order </span>
          <span className="tabular font-semibold">{order.orderNumber}</span>
        </p>
        {link}
      </div>
    );
  }
  return (
    <div className="border-b border-espresso/10 bg-cream">
      <div className="container-cafe flex items-center justify-between gap-4 py-2.5 text-[0.9375rem]">
        <p className="min-w-0 truncate">
          <span className="hidden sm:inline">Your order </span>
          <span className="tabular font-semibold">{order.orderNumber}</span>
        </p>
        {link}
      </div>
    </div>
  );
}
