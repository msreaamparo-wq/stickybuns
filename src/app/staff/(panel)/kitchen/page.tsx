import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { KitchenBoard } from "@/components/staff/kitchen-board";

export const metadata: Metadata = {
  title: "Kitchen view",
  robots: { index: false },
};

export default async function KitchenPage() {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  // The owner runs these screens inside the owner portal.
  if (profile.role === "owner") redirect("/owner/kitchen");
  return (
    <>
      <PanelHeader title="Kitchen" />
      <KitchenBoard />
    </>
  );
}
