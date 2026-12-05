import type { Metadata } from "next";
import { getCategories, getMenu, getSettings } from "@/lib/data";
import Link from "next/link";
import { summarizeHours, telHref } from "@/lib/format";
import { MenuBrowser } from "@/components/menu-browser";
import { isOrderable } from "@/lib/menu";
import { PageIntro } from "@/components/page-intro";
import { OrderSteps } from "@/components/order-steps";
import { OrderMethodBar } from "@/components/order-method-bar";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "Coffee, barista drinks, frappes, pastries and cakes at Stickybuns Cafe, Guindulman. Order online for pickup or dine-in.",
};

// Served from the cache; owner and staff changes (prices, sold out) refresh it at once.
export const revalidate = 600;

export default async function MenuPage() {
  const [products, categories, settings] = await Promise.all([
    getMenu(),
    getCategories(),
    getSettings(),
  ]);

  return (
    <>
      <PageIntro title="Menu">
        <p>
          {products.some(isOrderable) && settings?.accepting_orders
            ? "Choose your drinks and pastries, add them to your cart, and pick them up at the counter or have them at your table."
            : "Coffee, frappes, barista specials, pastries and cakes, freshly made in Guindulman."}
        </p>
      </PageIntro>
      <div className="container-cafe pb-24">
        {settings && !settings.accepting_orders && (
          <p
            role="status"
            className="mb-8 rounded-sm border border-warning/30 bg-[#f8efdc] px-4 py-3 text-[0.9375rem] text-warning"
          >
            Online ordering is paused right now. You can still browse the menu.
          </p>
        )}
        {products.length === 0 ? (
          <div className="grid gap-10 border-y hairline py-14 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-[2rem] leading-tight">
                Order by phone for now
              </h2>
              <p className="mt-3 max-w-xl text-warmgray">
                The café serves espresso drinks, frappes, barista specials,
                pastries and cakes. Prices appear here once the café adds them;
                until then, call to order or ask what is fresh today.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                {settings?.phone && (
                  <a
                    href={telHref(settings.phone)}
                    className="btn btn-primary tabular"
                  >
                    Call {settings.phone}
                  </a>
                )}
                {settings?.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    className="btn btn-secondary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    See today on Instagram
                  </a>
                )}
                <Link href="/visit-us" className="btn btn-quiet">
                  Map and directions
                </Link>
              </div>
            </div>
            {settings && settings.opening_hours.length > 0 && (
              <div>
                <h2 className="text-[1.5rem] leading-tight">Opening hours</h2>
                <dl className="mt-4 space-y-2 text-[0.9375rem]">
                  {summarizeHours(settings.opening_hours).map((h) => (
                    <div
                      key={h.days}
                      className="flex justify-between gap-6 border-b hairline pb-2"
                    >
                      <dt>{h.days}</dt>
                      <dd className="tabular text-warmgray">{h.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        ) : (
          <>
            {settings?.accepting_orders && products.some(isOrderable) && (
              <OrderMethodBar />
            )}
            <MenuBrowser
              products={products}
              categories={categories}
              phone={settings?.phone}
              checkout={{
                orderTypes: (
                  settings?.enabled_order_types ?? ["pickup"]
                ).filter(
                  (t) => t !== "delivery" || settings?.delivery_confirmed,
                ),
                acceptingOrders: Boolean(settings?.accepting_orders),
                serviceFee: Number(settings?.service_fee ?? 0),
                deliveryFee: Number(settings?.delivery_fee ?? 0),
                deliveryArea: settings?.delivery_area ?? null,
                delivery: {
                  cafe:
                    settings?.cafe_lat != null && settings?.cafe_lng != null
                      ? { lat: settings.cafe_lat, lng: settings.cafe_lng }
                      : null,
                  baseFee: Number(settings?.delivery_fee ?? 0),
                  baseKm: Number(settings?.delivery_base_km ?? 4),
                  perKm: Number(settings?.delivery_per_km ?? 0),
                  maxKm: Number(settings?.delivery_max_km ?? 15),
                },
              }}
            />
            {settings?.accepting_orders && products.some(isOrderable) && (
              <div className="mt-20">
                <OrderSteps />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
