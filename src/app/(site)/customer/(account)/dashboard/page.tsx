import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";
import { CustomerOrdersList } from "../orders-list";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function CustomerDashboard() {
  const { profile } = await requireRole(["customer"]);
  const supabase = await createClient();
  // RLS returns only this customer's own orders.
  const { data } = await supabase
    .from("sb_orders")
    .select("*, items:sb_order_items(*)")
    .order("created_at", { ascending: false })
    .limit(5);
  const orders = (data ?? []) as Order[];
  const active = orders.filter((o) => !["completed", "cancelled"].includes(o.status));

  return (
    <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[2rem] leading-tight">Recent orders</h2>
          <Link href="/customer/orders" className="btn btn-quiet">
            All orders
          </Link>
        </div>
        {active.length > 0 && (
          <p className="mt-3 text-[0.9375rem] text-warmgray">
            {active.length} order{active.length === 1 ? " is" : "s are"} in progress. Select one to see where it is.
          </p>
        )}
        <div className="mt-6">
          <CustomerOrdersList orders={orders} />
        </div>
      </section>
      <aside className="panel h-fit p-6">
        <h2 className="text-2xl">Your details</h2>
        <dl className="mt-4 space-y-3 text-[0.9375rem]">
          <div>
            <dt className="text-warmgray">Name</dt>
            <dd>{profile.full_name || "Not set"}</dd>
          </div>
          <div>
            <dt className="text-warmgray">Email</dt>
            <dd>{profile.email}</dd>
          </div>
          <div>
            <dt className="text-warmgray">Mobile</dt>
            <dd className="tabular">{profile.phone || "Not set"}</dd>
          </div>
        </dl>
        <Link href="/customer/profile" className="btn btn-secondary btn-sm mt-6">
          Edit details
        </Link>
      </aside>
    </div>
  );
}
