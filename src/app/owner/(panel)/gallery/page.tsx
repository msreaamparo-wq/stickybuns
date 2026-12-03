import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { GalleryImage } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { GalleryManager } from "@/components/owner/gallery-manager";

export const metadata: Metadata = { title: "Gallery", robots: { index: false } };

export default async function OwnerGallery() {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const { data } = await supabase.from("sb_gallery_images").select("*").order("display_order");
  return (
    <>
      <PanelHeader title="Gallery" />
      <GalleryManager images={(data ?? []) as GalleryImage[]} />
    </>
  );
}
