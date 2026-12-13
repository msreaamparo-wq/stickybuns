import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { OrderTracker } from "@/components/order-tracker";
import { STOCK } from "@/lib/stock-photos";

export const metadata: Metadata = { title: "Track your order", robots: { index: false } };

export default async function OrderTrackingPage({ searchParams }: PageProps<"/order-tracking">) {
  const { order, placed } = await searchParams;
  return (
    <>
      <PageIntro title={placed ? "Thank you" : "Track your order"} photo={STOCK.cinnamonRolls} compact>
        {placed ? "Your order is in. Follow it here until it's ready." : "Enter your order number to see where your order is."}
      </PageIntro>
      <div className="container-cafe pb-24">
        <OrderTracker initialOrder={typeof order === "string" ? order.toUpperCase() : undefined} placed={placed === "1"} />
      </div>
    </>
  );
}
