import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import type { ReviewItem } from "@/lib/menu-review";
import { PanelHeader } from "@/components/dashboard-shell";
import { MenuReview } from "@/components/owner/menu-review";

export const metadata: Metadata = { title: "Review menu prices", robots: { index: false } };

type Row = {
  id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  base_price: number | string | null;
  image_url: string | null;
  is_published: boolean;
  price_approved: boolean;
  menu_group?: string | null;
  display_order: number;
  variants: { id: string; variant_name: string; price: number | string; is_active: boolean; display_order: number }[];
};

export default async function MenuReviewPage() {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const [{ data: products, error }, { data: cats }] = await Promise.all([
    supabase
      .from("sb_products")
      .select("*, variants:sb_product_variants(id,variant_name,price,is_active,display_order)")
      .is("archived_at", null)
      .order("display_order"),
    supabase.from("sb_categories").select("*").eq("is_active", true).order("display_order"),
  ]);
  const categories = (cats ?? []) as Category[];
  const order = new Map(categories.map((c, i) => [c.id, i]));
  const items: (ReviewItem & { rank?: number })[] = ((products ?? []) as Row[])
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category_id: p.category_id,
      base_price: p.base_price === null ? null : Number(p.base_price),
      image_url: p.image_url,
      is_published: p.is_published,
      price_approved: p.price_approved,
      menu_group: p.menu_group ?? null,
      variants: (p.variants ?? [])
        .sort((a, b) => a.display_order - b.display_order)
        .map((v) => ({ id: v.id, variant_name: v.variant_name, price: Number(v.price), is_active: v.is_active })),
      rank: (order.get(p.category_id ?? "") ?? 999) * 10000 + p.display_order,
    }))
    .sort((a, b) => a.rank - b.rank)
    .map((item) => ({ ...item, rank: undefined }));

  // Suggest a sticky bun draft only when nothing like it exists yet; the owner decides.
  const hasStickyBun = items.some((i) => /sticky\s*bun/i.test(i.name));
  const pastries = categories.find((c) => /pastr/i.test(c.name));

  return (
    <>
      <p className="mb-2">
        <Link href="/owner/menu" className="btn btn-quiet text-[0.9375rem]">Back to menu</Link>
      </p>
      <PanelHeader title="Review menu prices" />
      <div className="mb-8 max-w-3xl space-y-3 text-[0.9375rem] text-warmgray">
        <p>
          The starting prices were copied from an old public menu photo, so none of them is approved. Check each item against
          the prices you charge today, rename placeholder options like &ldquo;Option 1&rdquo; to what customers choose (for
          example a size, or hot and iced, only if you offer them), then select the items and approve them.
        </p>
        <p>
          Approved items can be ordered online. Nothing is approved for you, and every change is saved under your account in the{" "}
          <Link href="/owner/audit-logs" className="link">activity log</Link>.
        </p>
      </div>

      {!hasStickyBun && (
        <aside className="panel mb-8 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[1.25rem] leading-tight">No sticky bun on the menu yet</h2>
            <p className="mt-1 max-w-2xl text-[0.9375rem] text-warmgray">
              If you sell sticky buns, start a draft and fill in the real name, price and description. It stays hidden until you
              publish it.
            </p>
          </div>
          <Link
            href={`/owner/menu/new?name=${encodeURIComponent("Sticky bun")}${pastries ? `&category=${pastries.id}` : ""}`}
            className="btn btn-secondary btn-sm shrink-0"
          >
            Start a sticky bun draft
          </Link>
        </aside>
      )}

      {error ? (
        <p role="alert" className="text-danger">The menu couldn&apos;t load: {error.message}</p>
      ) : (
        <MenuReview items={items} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      )}
    </>
  );
}
