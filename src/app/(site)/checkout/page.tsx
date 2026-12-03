import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { PageIntro } from "@/components/page-intro";
import { CheckoutForm } from "@/components/checkout-form";
import { pickupSlots } from "@/lib/pickup-slots";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [settings, session] = await Promise.all([getSettings(), getSession()]);
  const customer = session?.profile?.role === "customer" ? session.profile : null;
  const gcashReady =
    settings?.enabled_payment_methods.includes("gcash") && settings.gcash_account_name && settings.gcash_number
      ? { name: settings.gcash_account_name, number: settings.gcash_number }
      : null;
  // Only offer what the owner has enabled. Delivery stays hidden unless the owner confirmed it.
  const orderTypes = (settings?.enabled_order_types ?? ["pickup"]).filter((t) => t !== "delivery" || settings?.delivery_confirmed);
  const paymentMethods = (settings?.enabled_payment_methods ?? ["cash"]).filter((m) => m !== "gcash" || gcashReady);

  return (
    <>
      <PageIntro title="Checkout" />
      <div className="container-cafe pb-24">
        <CheckoutForm
          orderTypes={orderTypes}
          paymentMethods={paymentMethods}
          serviceFee={settings?.service_fee ?? 0}
          acceptingOrders={settings?.accepting_orders ?? false}
          gcash={gcashReady}
          prefill={{ name: customer?.full_name ?? "", phone: customer?.phone ?? "" }}
          signedIn={Boolean(customer)}
          deliveryFee={Number(settings?.delivery_fee ?? 0)}
          deliveryArea={settings?.delivery_area ?? null}
          pickupDays={settings?.scheduled_pickup ? pickupSlots(settings.opening_hours ?? []) : []}
        />
      </div>
    </>
  );
}
