import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { StaffOverview } from "@/components/staff/staff-board";

export const metadata: Metadata = { title: "Staff overview", robots: { index: false } };

export default async function StaffDashboard() {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  // The owner runs these screens inside the owner portal.
  if (profile.role === "owner") redirect("/owner/dashboard");
  return (
    <>
      <PanelHeader title="Today" />
      <StaffOverview canRecordPayments={profile.can_record_payments} />
    </>
  );
}
