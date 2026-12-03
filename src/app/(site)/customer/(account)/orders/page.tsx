import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { CustomerOrdersList } from "../orders-list";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

export default async function CustomerOrders() {
  await requireRole(["customer"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sb_orders")
    .select("*, items:sb_order_items(*)")
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <section>
      <h2 className="text-[2rem] leading-tight">Order history</h2>
      {error ? (
        <p role="alert" className="mt-6 text-danger">
          Your orders couldn&apos;t load. Refresh the page to try again.
        </p>
      ) : (
        <div className="mt-6">
          <CustomerOrdersList orders={(data ?? []) as Order[]} />
        </div>
      )}
    </section>
  );
}
