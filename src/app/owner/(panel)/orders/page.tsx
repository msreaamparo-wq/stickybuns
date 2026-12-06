import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { hasFilters, parseOrderFilters, PAGE_SIZE } from "@/lib/order-filters";
import { queryOrders } from "@/lib/order-queries";
import { PanelHeader } from "@/components/dashboard-shell";
import { OrderFiltersForm, Pagination } from "@/components/order-filters-form";
import { OrdersTable } from "@/components/orders-table";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

export default async function OwnerOrders({ searchParams }: PageProps<"/owner/orders">) {
  await requireRole(["owner"]);
  const filters = parseOrderFilters(await searchParams);
  const { orders, total, error } = await queryOrders(filters);
  return (
    <>
      <PanelHeader title="Orders">
        <Link href="/owner/orders/new" className="btn btn-primary btn-sm">New order</Link>
      </PanelHeader>
      <OrderFiltersForm action="/owner/orders" filters={filters} />
      {error ? <p role="alert" className="text-danger">Orders couldn&apos;t load: {error}</p> : <OrdersTable orders={orders} empty={hasFilters(filters) ? (<><p className="font-medium text-espresso">No orders match these filters</p><p className="mt-1">Try a wider date range or fewer filters.</p><Link href="/owner/orders" className="btn btn-secondary btn-sm mt-4">Reset filters</Link></>) : (<><p className="font-medium text-espresso">No orders yet</p><p className="mt-1">Orders from the website and the counter appear here.</p><Link href="/owner/orders/new" className="btn btn-primary btn-sm mt-4">New order</Link></>)} detailHref={(o) => `/owner/orders/${o.id}`} />}
      <Pagination base="/owner/orders" filters={filters} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
