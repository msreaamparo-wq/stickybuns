import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getCategories, getMenu, getSettingsFresh } from "@/lib/data";
import { isOrderable } from "@/lib/menu";
import { PanelHeader } from "@/components/dashboard-shell";
import { NewOrderForm, type PickItem } from "@/components/owner/new-order-form";

export const metadata: Metadata = { title: "New order", robots: { index: false } };

export default async function NewOrderPage() {
  await requireRole(["owner"]);
  const [menu, categories, settings] = await Promise.all([getMenu(), getCategories(), getSettingsFresh()]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const order = new Map(categories.map((c, i) => [c.id, i]));
  const items: PickItem[] = menu
    .filter((p) => !p.price_pending)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: (p.category_id && catName.get(p.category_id)) || "Other",
      categoryOrder: p.category_id ? order.get(p.category_id) ?? 999 : 999,
      basePrice: p.base_price,
      available: isOrderable(p),
      soldOut: !p.is_available,
      variants: p.variants.map((v) => ({ id: v.id, name: v.variant_name, price: v.price })),
    }))
    .sort((a, b) => a.categoryOrder - b.categoryOrder);
  const types = (settings?.enabled_order_types ?? []).filter((t): t is "pickup" | "dine_in" => t === "pickup" || t === "dine_in");
  return (
    <>
      <PanelHeader title="New order">
        <Link href="/owner/orders" className="btn btn-secondary btn-sm">Back to orders</Link>
      </PanelHeader>
      {!settings?.accepting_orders && (
        <p role="alert" className="mb-6 max-w-3xl rounded-sm border border-[#e9cf9f] bg-[#fbf3e3] p-4 text-[0.9375rem]">
          Orders are paused in <Link href="/owner/settings#settings-ordering" className="link">Online ordering</Link>, so new orders, including
          counter orders, can&apos;t be saved right now. Turn ordering on to take this order.
        </p>
      )}
      <NewOrderForm
        items={items}
        serviceFee={Number(settings?.service_fee ?? 0)}
        orderTypes={types.length ? types : ["pickup"]}
        paymentMethods={(settings?.enabled_payment_methods ?? ["cash"]) as ("cash" | "gcash")[]}
        paused={!settings?.accepting_orders}
      />
    </>
  );
}
