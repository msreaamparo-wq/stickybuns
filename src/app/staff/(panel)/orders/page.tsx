import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { StaffOrders } from "@/components/staff/staff-board";

export const metadata: Metadata = { title: "Incoming orders", robots: { index: false } };

export default async function StaffOrdersPage() {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  return (
    <>
      <PanelHeader title="Incoming orders" />
      <StaffOrders canRecordPayments={profile.role === "owner" || profile.can_record_payments} />
    </>
  );
}
