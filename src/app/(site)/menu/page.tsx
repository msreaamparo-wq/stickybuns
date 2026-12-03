import type { Metadata } from "next";
import { getCategories, getMenu, getSettings } from "@/lib/data";
import { telHref } from "@/lib/format";
import { MenuBrowser } from "@/components/menu-browser";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Menu",
  description: "Coffee, barista drinks, frappes, pastries and cakes at Stickybuns Cafe, Guindulman. Order online for pickup or dine-in.",
};

export default async function MenuPage({ searchParams }: PageProps<"/menu">) {
  const { category } = await searchParams;
  const [products, categories, settings] = await Promise.all([getMenu(), getCategories(), getSettings()]);

  return (
    <>
      <PageIntro title="Menu">
        <p>
          Choose your drinks and pastries, add them to your cart, and pick them up at the counter or have them at your table.
        </p>
      </PageIntro>
      <div className="container-cafe pb-24">
        {settings && !settings.accepting_orders && (
          <p role="status" className="mb-8 rounded-sm border border-warning/30 bg-[#f8efdc] px-4 py-3 text-[0.9375rem] text-warning">
            Online ordering is paused right now. You can still browse the menu.
          </p>
        )}
        {products.length === 0 ? (
          <div className="border-y hairline py-20 text-center">
            <p className="display text-3xl">The online menu is being finalised.</p>
            <p className="mx-auto mt-3 max-w-md text-warmgray">
              Items appear here once the café confirms their prices.
              {settings?.phone && (
                <>
                  {" "}
                  To order now, call{" "}
                  <a href={telHref(settings.phone)} className="link tabular">
                    {settings.phone}
                  </a>
                  .
                </>
              )}
            </p>
          </div>
        ) : (
          <MenuBrowser products={products} categories={categories} initialCategory={typeof category === "string" ? category : undefined} />
        )}
      </div>
    </>
  );
}
