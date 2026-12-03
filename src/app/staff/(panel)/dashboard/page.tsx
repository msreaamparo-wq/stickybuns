import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { StaffOverview } from "@/components/staff/staff-board";

export const metadata: Metadata = { title: "Staff overview", robots: { index: false } };

export default async function StaffDashboard() {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  return (
    <>
      <PanelHeader title="Today" />
      <StaffOverview canRecordPayments={profile.role === "owner" || profile.can_record_payments} />
    </>
  );
}
