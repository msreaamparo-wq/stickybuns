import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPeso } from "@/lib/format";
import { lowestPrice } from "@/lib/menu";
import type { Category, Product } from "@/lib/types";
import { MenuArt, artKindFor } from "@/components/menu-art";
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
            className={`inline-flex min-h-11 items-center rounded-xs px-3 text-[0.9375rem] transition-colors duration-200 ${view === k ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>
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
        <div className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">
          <p className="font-medium text-espresso">{view === "archived" ? "No archived items" : view === "drafts" ? "Every item is published" : view === "published" ? "Nothing is published yet" : "No menu items yet"}</p>
          <p className="mt-1">{view === "archived" ? "Items you archive are kept here and can be restored." : "Add an item, or publish one from its page."}</p>
          {view === "all" ? <Link href="/owner/menu/new" className="btn btn-primary btn-sm mt-4">Add menu item</Link> : <Link href="/owner/menu" className="btn btn-secondary btn-sm mt-4">Show all items</Link>}
        </div>
      ) : (
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.id ?? "none"}>
              <h2 className="text-[1.5rem]">{g.name}</h2>
              <ul className="panel mt-3 divide-y divide-beige" aria-label={`${g.name} items`}>
                {g.items.map((p) => {
                  const price = lowestPrice(p);
                  return (
                    <li key={p.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors hover:bg-[#fbf6ee] md:grid-cols-[2.75rem_minmax(0,1fr)_8rem_10rem_auto]">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="size-11 rounded-xs object-cover" />
                      ) : (
                        <span className="grid size-11 place-items-center rounded-xs bg-cream text-caramel" title="No photo yet: the website shows this drawing">
                          <MenuArt kind={artKindFor(g.name)} className="size-8" />
                          <span className="sr-only">No photo yet</span>
                        </span>
                      )}
                      <div className="min-w-0">
                        <Link href={`/owner/menu/${p.id}`} className="block truncate py-2 font-semibold hover:underline hover:underline-offset-4 md:py-3">{p.name}</Link>
                        <span className="tabular text-[0.875rem] text-warmgray md:hidden">
                          {price === null ? "Price not set" : (p.variants?.length ?? 0) > 1 ? `from ${formatPeso(price)}` : formatPeso(price)}
                        </span>
                      </div>
                      <span className="tabular hidden text-[0.9375rem] md:block">
                        {price === null ? <span className="text-warning">Not set</span> : (p.variants?.length ?? 0) > 1 ? `from ${formatPeso(price)}` : formatPeso(price)}
                      </span>
                      <span className="col-start-2 md:col-start-auto">
                        {p.archived_at ? <span className="badge bg-cream text-warmgray">Archived</span>
                          : p.is_published && p.price_approved ? <span className="badge bg-[#e6efe3] text-success">On the menu</span>
                          : p.is_published ? <span className="badge bg-[#f8efdc] text-warning">Price to confirm</span>
                          : p.price_approved ? <span className="badge bg-cream text-espresso">Hidden</span>
                          : <span className="badge bg-cream text-warmgray">Hidden, price unverified</span>}
                      </span>
                      <div className="col-span-2 md:col-span-1">
                        {!p.archived_at ? (
                          <MenuRowToggles id={p.id} name={p.name} published={p.is_published} approved={p.price_approved} available={p.is_available} />
                        ) : (
                          <div className="flex justify-end"><Link href={`/owner/menu/${p.id}`} className="btn btn-secondary btn-sm">Open to restore</Link></div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
