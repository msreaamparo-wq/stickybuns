import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { ProductForm } from "@/components/owner/product-form";

export const metadata: Metadata = { title: "Edit menu item", robots: { index: false } };

export default async function EditProduct({ params, searchParams }: PageProps<"/owner/menu/[id]">) {
  await requireRole(["owner"]);
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: categories } = await supabase.from("sb_categories").select("*").order("display_order");
  let product: Product | null = null;
  if (id !== "new") {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const { data } = await supabase.from("sb_products").select("*, variants:sb_product_variants(*)").eq("id", id).maybeSingle();
    if (!data) notFound();
    product = {
      ...data,
      base_price: data.base_price === null ? null : Number(data.base_price),
      variants: (data.variants ?? [])
        .map((v: { price: number | string; display_order: number }) => ({ ...v, price: Number(v.price) }))
        .sort((a: { display_order: number }, b: { display_order: number }) => a.display_order - b.display_order),
    } as Product;
  }
  // "Start a draft" links can suggest a name and category; the owner reviews them before saving.
  const cats = (categories ?? []) as Category[];
  const prefillName = id === "new" && typeof sp.name === "string" ? sp.name.trim().slice(0, 120) : undefined;
  const prefillCategory = id === "new" && typeof sp.category === "string" && cats.some((c) => c.id === sp.category) ? sp.category : undefined;
  return (
    <>
      <p className="mb-2"><Link href="/owner/menu" className="btn btn-quiet text-[0.9375rem]">Back to menu</Link></p>
      <PanelHeader title={product ? product.name : "New menu item"} />
      {product?.archived_at && <p className="mb-6 rounded-xs dash-lane px-4 py-3">This item is archived and hidden from the website.</p>}
      {prefillName && (
        <p className="mb-6 max-w-2xl rounded-xs dash-lane px-4 py-3 text-[0.9375rem]">
          This starts a new draft called &ldquo;{prefillName}&rdquo;. Change the name, add the real price and a description
          if you have one. It stays hidden from the website until you tick &ldquo;Show on the menu&rdquo;, and it can&apos;t
          be ordered until you approve the price.
        </p>
      )}
      <ProductForm product={product} categories={cats} prefill={{ name: prefillName, categoryId: prefillCategory }} />
    </>
  );
}
