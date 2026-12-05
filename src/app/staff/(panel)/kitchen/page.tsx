import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { KitchenBoard } from "@/components/staff/kitchen-board";

export const metadata: Metadata = {
  title: "Kitchen view",
  robots: { index: false },
};

export default async function KitchenPage() {
  await requireRole(["staff", "owner"], "staff");
  return (
    <>
      <KitchenBoard />
    </>
  );
}
