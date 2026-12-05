import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getSettingsFresh } from "@/lib/data";
import { PanelHeader } from "@/components/dashboard-shell";
import { SettingsForm } from "@/components/owner/settings-form";

export const metadata: Metadata = { title: "Business settings", robots: { index: false } };

export default async function OwnerSettings() {
  await requireRole(["owner"]);
  const s = await getSettingsFresh();
  return (
    <>
      <PanelHeader title="Business settings" />
      {s ? <SettingsForm s={s} /> : <p className="text-danger">Business settings are missing. Run the database migrations first.</p>}
    </>
  );
}
