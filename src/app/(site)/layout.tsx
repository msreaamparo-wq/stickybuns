import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getSettings } from "@/lib/data";
import { OrderChoiceProvider, type OrderChoiceInfo } from "@/components/order-choice";
import { CartToast } from "@/components/cart-toast";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  const types = settings?.enabled_order_types ?? ["pickup"];
  const orderInfo: OrderChoiceInfo = {
    pickup: types.includes("pickup"),
    dineIn: types.includes("dine_in"),
    // Delivery is offered only when the owner confirmed it and switched it on (the database enforces the same).
    delivery: types.includes("delivery") && Boolean(settings?.delivery_confirmed),
    scheduledPickup: settings?.scheduled_pickup ?? false,
    deliveryArea: settings?.delivery_area ?? null,
    deliveryFee: Number(settings?.delivery_fee ?? 0),
    phone: settings?.phone ?? null,
    acceptingOrders: settings?.accepting_orders ?? false,
  };
  return (
    <OrderChoiceProvider info={orderInfo}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-espresso focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter settings={settings} />
      <CartToast />
    </OrderChoiceProvider>
  );
}
