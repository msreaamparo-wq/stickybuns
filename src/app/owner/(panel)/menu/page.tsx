import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPeso } from "@/lib/format";
import { lowestPrice } from "@/lib/menu";
import type { Category, Product } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { MenuRowToggles } from "@/components/owner/menu-row-toggles";

export const metadata: Metadata = { title: "Menu", robots: { index: false } };

const VIEWS = { all: "All", published: "Published", drafts: "Not published", archived: "Archived" } as const;

export default async function OwnerMenu({ searchParams }: PageProps<"/owner/menu">) {
  await requireRole(["owner"]);
  const sp = await searchParams;
  const view = (typeof sp.view === "string" && sp.view in VIEWS ? sp.view : "all") as keyof typeof VIEWS;
  const supabase = await createClient();
  const [{ data: products }, { data: cats }] = await Promise.all([
    supabase.from("sb_products").select("*, variants:sb_product_variants(*)").order("display_order"),
    supabase.from("sb_categories").select("*").order("display_order"),
  ]);
  const all = ((products ?? []) as Product[]).map((p) => ({
    ...p,
    base_price: p.base_price === null ? null : Number(p.base_price),
    variants: (p.variants ?? []).filter((v) => v.is_active).map((v) => ({ ...v, price: Number(v.price) })),
  }));
  const list = all.filter((p) =>
    view === "archived" ? p.archived_at : view === "published" ? !p.archived_at && p.is_published : view === "drafts" ? !p.archived_at && !p.is_published : !p.archived_at,
  );
  const categories = (cats ?? []) as Category[];
  const groups = [...categories.map((c) => ({ id: c.id, name: c.name })), { id: null, name: "No category" }]
    .map((g) => ({ ...g, items: list.filter((p) => p.category_id === g.id) }))
    .filter((g) => g.items.length);

  return (
    <>
      <PanelHeader title="Menu">
        <Link href="/owner/menu/review" className="btn btn-primary btn-sm">Review prices</Link>
        <Link href="/owner/menu/new" className="btn btn-secondary btn-sm">Add menu item</Link>
      </PanelHeader>
      <nav aria-label="Filter menu items" className="mb-6 flex flex-wrap gap-1">
        {Object.entries(VIEWS).map(([k, label]) => (
          <Link key={k} href={`/owner/menu?view=${k}`} aria-current={view === k ? "page" : undefined}
            className={`rounded-xs px-3 py-1.5 text-[0.9375rem] transition-colors duration-200 ${view === k ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {view !== "archived" && all.some((p) => !p.price_approved && !p.archived_at) && (
        <p className="mb-6 max-w-3xl text-[0.9375rem] text-warmgray">
          Starter items came from the café&apos;s public menu photo. Items marked &ldquo;Price to confirm&rdquo; show on the website but
          can&apos;t be ordered yet. Use <Link href="/owner/menu/review" className="link">Review prices</Link> to check every
          price, name the options and approve many items at once.
        </p>
      )}
      {groups.length === 0 ? (
        <p className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">No items here.</p>
      ) : (
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.id ?? "none"}>
              <h2 className="text-[1.5rem]">{g.name}</h2>
              <div className="panel mt-3 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-[0.9375rem]">
                  <thead className="border-b hairline text-[0.8125rem] text-warmgray">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-medium">Item</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Price</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                      <th scope="col" className="px-4 py-2.5 font-medium">Quick changes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige">
                    {g.items.map((p) => {
                      const price = lowestPrice(p);
                      return (
                        <tr key={p.id}>
                          <td className="px-4 py-3">
                            <Link href={`/owner/menu/${p.id}`} className="link font-semibold">{p.name}</Link>
                            {!p.image_url && <span className="block text-[0.8125rem] text-warmgray">No photo</span>}
                          </td>
                          <td className="tabular px-4 py-3">
                            {price === null ? <span className="text-warning">Not set</span> : (p.variants?.length ?? 0) > 1 ? `from ${formatPeso(price)}` : formatPeso(price)}
                          </td>
                          <td className="px-4 py-3">
                            {p.archived_at ? <span className="badge bg-cream text-warmgray">Archived</span>
                              : p.is_published && p.price_approved ? <span className="badge bg-[#e6efe3] text-success">On the menu</span>
                              : p.is_published ? <span className="badge bg-[#f8efdc] text-warning">Price to confirm</span>
                              : p.price_approved ? <span className="badge bg-cream text-espresso">Approved, hidden</span>
                              : <span className="badge bg-cream text-warmgray">Hidden, price unverified</span>}
                          </td>
                          <td className="px-4 py-3">
                            {!p.archived_at && <MenuRowToggles id={p.id} published={p.is_published} approved={p.price_approved} available={p.is_available} />}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
