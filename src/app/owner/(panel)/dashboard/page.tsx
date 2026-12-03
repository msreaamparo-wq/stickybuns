import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPeso, ORDER_STATUS_LABEL } from "@/lib/format";
import { manilaStartOfDay, salesReport } from "@/lib/reports";
import { queryOrders } from "@/lib/order-queries";
import { createClient } from "@/lib/supabase/server";
import { PanelHeader } from "@/components/dashboard-shell";
import { OrdersTable } from "@/components/orders-table";
import { Stat } from "@/components/owner/stat";

export const metadata: Metadata = { title: "Owner overview", robots: { index: false } };

export default async function OwnerDashboard() {
  await requireRole(["owner"]);
  const start = manilaStartOfDay();
  const tomorrow = new Date(start.getTime() + 86400_000);
  const supabase = await createClient();
  const [today, allTime, recent, drafts, inquiries] = await Promise.all([
    salesReport(start, tomorrow),
    salesReport(new Date("2020-01-01T00:00:00+08:00"), tomorrow, "year"),
    queryOrders({ page: 1 }, { pageSize: 8 }),
    supabase.from("sb_products").select("id", { count: "exact", head: true }).eq("is_published", false).is("archived_at", null),
    supabase.from("sb_customer_inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);
  const t = today.report;
  const statuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"] as const;

  return (
    <>
      <PanelHeader title="Overview">
        <Link href="/staff/orders" className="btn btn-primary btn-sm">Open live order board</Link>
      </PanelHeader>
      {(today.error || allTime.error) && <p role="alert" className="mb-6 text-danger">Figures couldn&apos;t load: {today.error ?? allTime.error}</p>}

      <h2 className="text-[1.5rem]">Today</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Today's sales (paid)" value={formatPeso(t?.paid_revenue ?? 0)} />
        <Stat label="Orders today" value={t?.total_orders ?? 0} />
        <Stat label="Unpaid today" value={formatPeso(t?.unpaid_total ?? 0)} hint={`${t?.unpaid_orders ?? 0} orders`} />
        <Stat label="Total revenue (all time, paid)" value={formatPeso(allTime.report?.paid_revenue ?? 0)} hint={`Refunded: ${formatPeso(allTime.report?.refunded_total ?? 0)}`} />
      </dl>
      <dl className="mt-3 grid grid-cols-3 gap-3 md:grid-cols-6">
        {statuses.map((s) => (
          <Stat key={s} label={ORDER_STATUS_LABEL[s]} value={t?.by_status?.[s] ?? 0} />
        ))}
      </dl>

      {((drafts.count ?? 0) > 0 || (inquiries.count ?? 0) > 0) && (
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {(drafts.count ?? 0) > 0 && (
            <Link href="/owner/menu?view=drafts" className="panel block p-4 transition-colors duration-200 hover:bg-cream/50">
              <p className="font-semibold">{drafts.count} menu item{drafts.count === 1 ? "" : "s"} not published</p>
              <p className="text-[0.9375rem] text-warmgray">Confirm names and prices, then publish them to the website.</p>
            </Link>
          )}
          {(inquiries.count ?? 0) > 0 && (
            <Link href="/owner/customers#messages" className="panel block p-4 transition-colors duration-200 hover:bg-cream/50">
              <p className="font-semibold">{inquiries.count} new message{inquiries.count === 1 ? "" : "s"}</p>
              <p className="text-[0.9375rem] text-warmgray">From the contact form.</p>
            </Link>
          )}
        </div>
      )}

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-[1.5rem]">Latest orders</h2>
        <Link href="/owner/orders" className="btn btn-quiet">All orders</Link>
      </div>
      <div className="mt-4">
        <OrdersTable orders={recent.orders} detailHref={(o) => `/owner/orders/${o.id}`} />
      </div>
    </>
  );
}
