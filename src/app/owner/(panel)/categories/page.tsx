import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { CategoryManager } from "@/components/owner/category-manager";

export const metadata: Metadata = { title: "Categories", robots: { index: false } };

export default async function Categories() {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase.from("sb_categories").select("*").order("display_order"),
    supabase.from("sb_products").select("name, image_url, category_id, display_order").is("archived_at", null).order("display_order"),
  ]);
  const counts: Record<string, number> = {};
  const pictures: Record<string, { name: string; image_url: string | null }[]> = {};
  (prods ?? []).forEach((p) => {
    if (!p.category_id) return;
    counts[p.category_id] = (counts[p.category_id] ?? 0) + 1;
    (pictures[p.category_id] ??= []).push({ name: p.name, image_url: p.image_url });
  });
  return (
    <>
      <PanelHeader title="Menu categories" />
      <p className="mb-6 max-w-2xl text-warmgray">Categories group the menu on the website. Hidden categories keep their items but don&apos;t show them.</p>
      <CategoryManager key={(cats ?? []).map((c) => `${c.id}:${c.display_order}`).join(",")} categories={(cats ?? []) as Category[]} counts={counts} pictures={pictures} />
    </>
  );
}
