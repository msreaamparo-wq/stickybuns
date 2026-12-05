import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getGallery, getMenu, getSettings } from "@/lib/data";
import { isOrderable } from "@/lib/menu";
import {
  OrderChoiceProvider,
  type OrderChoiceInfo,
} from "@/components/order-choice";
import { CartToast } from "@/components/cart-toast";
import { ActiveOrderBar } from "@/components/active-order-bar";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, menu, gallery] = await Promise.all([
    getSettings(),
    getMenu(),
    getGallery(1),
  ]);
  // "Order now" appears only when something can actually be ordered online.
  const canOrder =
    Boolean(settings?.accepting_orders) && menu.some(isOrderable);
  // The gallery link appears once the café has added its own photos.
  const showGallery = gallery.length > 0;
  const types = settings?.enabled_order_types ?? ["pickup"];
  const orderInfo: OrderChoiceInfo = {
    pickup: types.includes("pickup"),
    dineIn: types.includes("dine_in"),
    // Delivery is offered only when the owner confirmed it and switched it on (the database enforces the same).
    delivery:
      types.includes("delivery") && Boolean(settings?.delivery_confirmed),
    scheduledPickup: settings?.scheduled_pickup ?? false,
    deliveryArea: settings?.delivery_area ?? null,
    deliveryFee: Number(settings?.delivery_fee ?? 0),
    phone: settings?.phone ?? null,
    acceptingOrders: canOrder,
  };
  return (
    <OrderChoiceProvider info={orderInfo}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-espresso focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>
      <SiteHeader canOrder={canOrder} showGallery={showGallery} />
      <ActiveOrderBar />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} showGallery={showGallery} />
      <CartToast />
    </OrderChoiceProvider>
  );
}
