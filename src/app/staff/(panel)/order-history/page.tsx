import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { parseOrderFilters, PAGE_SIZE } from "@/lib/order-filters";
import { queryOrders } from "@/lib/order-queries";
import { PanelHeader } from "@/components/dashboard-shell";
import { OrderFiltersForm, Pagination } from "@/components/order-filters-form";
import { OrdersTable } from "@/components/orders-table";

export const metadata: Metadata = { title: "Order history", robots: { index: false } };

export default async function StaffHistory({ searchParams }: PageProps<"/staff/order-history">) {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  // The owner runs these screens inside the owner portal.
  if (profile.role === "owner") redirect("/owner/orders");
  const filters = parseOrderFilters(await searchParams);
  const { orders, total, error } = await queryOrders(filters);
  return (
    <>
      <PanelHeader title="Order history" />
      <OrderFiltersForm action="/staff/order-history" filters={filters} />
      {error ? <p role="alert" className="text-danger">Orders couldn&apos;t load: {error}</p> : <OrdersTable orders={orders} />}
      <Pagination base="/staff/order-history" filters={filters} total={total} pageSize={PAGE_SIZE} />
    </>
  );
}
