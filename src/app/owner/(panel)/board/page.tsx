import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { StaffOrders } from "@/components/staff/staff-board";
import Link from "next/link";

export const metadata: Metadata = { title: "Order board", robots: { index: false } };

/** The same live board staff use, shown inside the owner portal so the owner keeps the owner menu. */
export default async function OwnerBoardPage() {
  await requireRole(["owner"]);
  return (
    <>
      <PanelHeader title="Order board">
        <Link href="/owner/orders/new" className="btn btn-primary btn-sm">New order</Link>
        <Link href="/owner/kitchen" className="btn btn-secondary btn-sm">Kitchen view</Link>
      </PanelHeader>
      <StaffOrders canRecordPayments />
    </>
  );
}
