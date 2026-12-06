import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { StaffOrders } from "@/components/staff/staff-board";

export const metadata: Metadata = { title: "Incoming orders", robots: { index: false } };

export default async function StaffOrdersPage() {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  // The owner runs these screens inside the owner portal.
  if (profile.role === "owner") redirect("/owner/board");
  return (
    <>
      <PanelHeader title="Incoming orders" />
      <StaffOrders canRecordPayments={profile.can_record_payments} />
    </>
  );
}
