import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { PageIntro } from "@/components/page-intro";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <>
      <PageIntro title="Your cart" />
      <div className="container-cafe pb-24">
        <CartView serviceFee={settings?.service_fee ?? 0} />
      </div>
    </>
  );
}
