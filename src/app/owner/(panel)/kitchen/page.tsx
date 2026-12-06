import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PanelHeader } from "@/components/dashboard-shell";
import { KitchenBoard } from "@/components/staff/kitchen-board";

export const metadata: Metadata = { title: "Kitchen view", robots: { index: false } };

export default async function OwnerKitchenPage() {
  await requireRole(["owner"]);
  return (
    <>
      <PanelHeader title="Kitchen">
        <Link href="/owner/board" className="btn btn-secondary btn-sm">Order board</Link>
      </PanelHeader>
      <KitchenBoard />
    </>
  );
}
