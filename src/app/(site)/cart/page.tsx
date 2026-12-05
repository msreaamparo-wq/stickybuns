import type { Metadata } from "next";
import { getMenu, getSettings } from "@/lib/data";
import { PageIntro } from "@/components/page-intro";
import { CartView } from "@/components/cart-view";
import { OrderMethodBar } from "@/components/order-method-bar";

// Public and the same for everyone: served from the cache, refreshed when the owner saves changes.
export const revalidate = 600;

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const [settings, menu] = await Promise.all([getSettings(), getMenu()]);
  // Best sellers first, then the rest of the menu, for the "add something else" row.
  const suggestions = [...menu.filter((p) => p.is_featured), ...menu.filter((p) => !p.is_featured)].filter((p) => p.is_available && !p.price_pending);
  return (
    <>
      <PageIntro title="Your cart" />
      <div className="container-cafe pb-24">
        <OrderMethodBar />
        <CartView
          serviceFee={settings?.service_fee ?? 0}
          deliveryFee={settings?.delivery_confirmed ? Number(settings.delivery_fee ?? 0) : 0}
          suggestions={suggestions}
        />
      </div>
    </>
  );
}
