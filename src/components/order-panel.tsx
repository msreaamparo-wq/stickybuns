"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { onOpenOrder } from "@/lib/open-order";
import { useRouter } from "next/navigation";
import { placeOrder } from "@/app/actions/orders";
import { cart, cartCount, cartSubtotal, useCart } from "@/lib/cart";
import { formatPeso, ORDER_TYPE_LABEL } from "@/lib/format";
import { saveRecentOrder, trackingPath } from "@/lib/recent-orders";
import type { OrderType } from "@/lib/types";
import { QuantityStepper } from "./cart-view";
import { CloseIcon } from "./icons";
import { DeliveryPin } from "./delivery-pin";
import { quoteDelivery, type DeliveryRule } from "@/lib/delivery";
import { usePlaceName } from "@/lib/use-place-name";

export type PanelCheckout = {
  orderTypes: OrderType[];
  acceptingOrders: boolean;
  serviceFee: number;
  deliveryFee: number;
  deliveryArea: string | null;
  delivery: DeliveryRule;
};

const PHONE = /^\+?\d{7,15}$/;

/**
 * "Your order" beside the menu, with checkout built in: change quantities, choose pickup or
 * dine-in, add a name and number, and place the order without leaving the menu. A side panel on
 * wide screens; on phones a bar at the bottom opens the same panel full screen.
 */
export function OrderPanel({ checkout }: { checkout: PanelCheckout }) {
  const items = useCart();
  const count = cartCount(items);
  const [sheet, setSheet] = useState(false);
  const aside = useRef<HTMLElement>(null);

  // "Cart" links land here: on phones the order sheet opens, on wide screens the panel is shown.
  useEffect(() => {
    const show = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        aside.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        aside.current?.querySelector<HTMLElement>("h2")?.focus();
      } else {
        setSheet(true);
      }
    };
    if (window.location.hash === "#order") {
      show();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    return onOpenOrder(show);
  }, []);

  return (
    <>
      <aside
        ref={aside}
        id="order"
        aria-labelledby="your-order"
        className="panel sticky top-[150px] hidden max-h-[calc(100dvh-170px)] overflow-y-auto p-5 lg:block"
      >
        <OrderContent checkout={checkout} headingId="your-order" />
      </aside>

      {count > 0 && !sheet && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t hairline bg-ivory px-4 py-3 shadow-[0_-8px_24px_-16px_rgb(34_20_13/0.4)] lg:hidden">
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="btn btn-primary w-full justify-between"
          >
            <span>
              Your order · {count} item{count === 1 ? "" : "s"}
            </span>
            <span className="tabular">
              {formatPeso(cartSubtotal(items) + (checkout.serviceFee || 0))}
            </span>
          </button>
        </div>
      )}
      {sheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="your-order-sheet"
          className="fixed inset-0 z-50 overflow-y-auto bg-ivory p-5 lg:hidden"
        >
          <button
            type="button"
            onClick={() => setSheet(false)}
            className="btn btn-quiet btn-sm mb-2 -ml-2"
            aria-label="Back to the menu"
          >
            <CloseIcon size={18} /> Keep browsing
          </button>
          <OrderContent checkout={checkout} headingId="your-order-sheet" />
        </div>
      )}
    </>
  );
}

function OrderContent({
  checkout,
  headingId,
}: {
  checkout: PanelCheckout;
  headingId: string;
}) {
  const router = useRouter();
  const items = useCart();
  const [type, setType] = useState<OrderType>(
    checkout.orderTypes[0] ?? "pickup",
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [address, setAddress] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  // If the map can't load (old phone, blocked network), the typed address is enough.
  const [noMap, setNoMap] = useState(false);
  const mapFailed = useCallback(() => setNoMap(true), []);
  const [showNote, setShowNote] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const subtotal = cartSubtotal(items);
  const fee = checkout.serviceFee || 0;
  const delivering = type === "delivery";
  const quote =
    delivering && pin ? quoteDelivery(checkout.delivery, pin) : null;
  const deliveryFee = delivering
    ? quote?.ok
      ? quote.fee
      : checkout.deliveryFee || 0
    : 0;
  const placeName = usePlaceName(delivering ? pin : null);
  const total = subtotal + fee + deliveryFee;
  const missing = [
    name.trim().length < 2 && "your name",
    !PHONE.test(phone.replace(/[^\d+]/g, "")) && "a valid phone number",
    delivering && address.trim().length < 10 && "your delivery address",
    delivering && !pin && !noMap && "your location on the map",
    quote && !quote.ok && "a location within our delivery area",
  ].filter(Boolean) as string[];

  function place() {
    setTried(true);
    setError(null);
    if (missing.length || !checkout.acceptingOrders) return;
    start(async () => {
      const res = await placeOrder({
        items: items.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
          instructions: l.instructions,
        })),
        name,
        phone,
        orderType: type,
        tableNumber: "",
        deliveryLat: delivering && pin ? pin.lat : null,
        deliveryLng: delivering && pin ? pin.lng : null,
        paymentMethod: "cash",
        instructions: note,
        deliveryAddress:
          delivering && pin
            ? `${address.trim().slice(0, 220)} · Map pin: https://www.google.com/maps?q=${pin.lat},${pin.lng}`
            : "",
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const o = res.data!;
      saveRecentOrder({
        orderNumber: o.orderNumber,
        token: o.trackingToken,
        placedAt: new Date().toISOString(),
        total: o.total,
      });
      cart.clear();
      router.push(
        `${trackingPath(o.orderNumber, o.trackingToken).replace("#", "&placed=1#")}`,
      );
    });
  }

  if (items.length === 0) {
    return (
      <>
        <h2
          id={headingId}
          tabIndex={-1}
          className="text-[1.5rem] leading-tight outline-none"
        >
          Your order
        </h2>
        <div className="mt-5 border-t hairline pt-8 text-center">
          <p className="font-medium">Your cart is empty</p>
          <p className="mt-1 text-[0.9375rem] text-warmgray">
            Add something delicious from the menu.
          </p>
        </div>
      </>
    );
  }

  return (
    <div>
      <h2
        id={headingId}
        tabIndex={-1}
        className="text-[1.5rem] leading-tight outline-none"
      >
        Your order
      </h2>
      <ul className="mt-4 divide-y divide-beige border-y hairline">
        {items.map((l) => (
          <li key={l.key} className="py-3">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-medium leading-snug">
                  {l.name}
                  {l.variantName && (
                    <span className="font-normal text-warmgray">
                      {" "}
                      · {l.variantName}
                    </span>
                  )}
                </p>
                <p className="tabular text-[0.8125rem] text-warmgray">
                  {formatPeso(l.unitPrice)} each
                </p>
              </div>
              <p className="tabular shrink-0 font-medium">
                {formatPeso(l.unitPrice * l.quantity)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <QuantityStepper
                value={l.quantity}
                min={1}
                onChange={(q) => cart.setQuantity(l.key, q)}
                label={l.name}
              />
              <button
                type="button"
                onClick={() => cart.remove(l.key)}
                className="text-[0.875rem] text-warmgray underline-offset-2 hover:text-danger hover:underline"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <dl className="tabular mt-3 space-y-1 text-[0.9375rem]">
        <div className="flex justify-between">
          <dt className="text-warmgray">Subtotal</dt>
          <dd>{formatPeso(subtotal)}</dd>
        </div>
        {fee > 0 && (
          <div className="flex justify-between">
            <dt className="text-warmgray">Service fee</dt>
            <dd>{formatPeso(fee)}</dd>
          </div>
        )}
        {delivering && (
          <div className="flex justify-between">
            <dt className="text-warmgray">Delivery fee</dt>
            <dd>
              {pin ? (
                formatPeso(deliveryFee)
              ) : (
                <span className="text-warmgray">Pin your location</span>
              )}
            </dd>
          </div>
        )}
        <div className="flex justify-between text-lg font-semibold">
          <dt>Total</dt>
          <dd>{formatPeso(total)}</dd>
        </div>
      </dl>

      <fieldset className="mt-6">
        <legend className="text-[0.8125rem] font-semibold tracking-wide text-warmgray">
          How would you like it?
        </legend>
        <div
          className="mt-2 grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${Math.min(checkout.orderTypes.length, 3)}, minmax(0, 1fr))`,
          }}
        >
          {checkout.orderTypes.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={`rounded-xs border px-3 py-2.5 text-[0.9375rem] font-medium transition-colors duration-200 ${type === t ? "border-espresso bg-espresso text-ivory" : "hairline hover:border-caramel-soft"}`}
            >
              {ORDER_TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      </fieldset>
      {delivering && (
        <fieldset className="mt-6 space-y-3">
          <legend className="text-[0.8125rem] font-semibold tracking-wide text-warmgray">
            Delivery location
          </legend>
          <DeliveryPin
            value={pin}
            onChange={setPin}
            onUnavailable={mapFailed}
            rule={checkout.delivery}
          />
          {pin && (
            <div role="status">
              {placeName && <p className="font-semibold">{placeName}</p>}
              {quote?.ok ? (
                <p className="tabular font-medium text-success">
                  {quote.km !== null
                    ? `About ${quote.km.toFixed(1)} km from us · `
                    : ""}
                  delivery fee {formatPeso(quote.fee)}
                </p>
              ) : quote ? (
                <p className="font-medium text-danger">
                  About {quote.km.toFixed(1)} km from us. {quote.reason}.
                </p>
              ) : null}
            </div>
          )}
          {!pin && (
            <p className="text-[0.8125rem] text-warmgray">
              Location is off. Tap &ldquo;Set my delivery location&rdquo; and
              move the map to your door.
            </p>
          )}
          <div>
            <label
              htmlFor={`${headingId}-address`}
              className="field-label text-[0.875rem]"
            >
              Address (house number, landmark)
            </label>
            <textarea
              id={`${headingId}-address`}
              className="input py-2"
              rows={2}
              maxLength={220}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          {checkout.deliveryArea && (
            <p className="text-[0.8125rem] text-warmgray">
              We deliver within {checkout.deliveryArea}.
            </p>
          )}
        </fieldset>
      )}
      <fieldset className="mt-6 space-y-3">
        <legend className="text-[0.8125rem] font-semibold tracking-wide text-warmgray">
          Your details
        </legend>
        <div>
          <label
            htmlFor={`${headingId}-name`}
            className="field-label text-[0.875rem]"
          >
            Full name
          </label>
          <input
            id={`${headingId}-name`}
            className="input min-h-10 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={120}
          />
        </div>
        <div>
          <label
            htmlFor={`${headingId}-phone`}
            className="field-label text-[0.875rem]"
          >
            Phone number
          </label>
          <input
            id={`${headingId}-phone`}
            className="input min-h-10 py-2"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="0917 123 4567"
          />
        </div>
        {showNote ? (
          <div>
            <label
              htmlFor={`${headingId}-note`}
              className="field-label text-[0.875rem]"
            >
              Note for the kitchen
            </label>
            <textarea
              id={`${headingId}-note`}
              className="input py-2"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowNote(true)}
            className="text-[0.9375rem] font-medium text-caramel hover:underline"
          >
            + Add a note for the kitchen (optional)
          </button>
        )}
      </fieldset>

      <div className="mt-6 border-t hairline pt-4">
        <p className="tabular flex justify-between text-lg font-semibold">
          <span>Total</span>
          <span>{formatPeso(total)}</span>
        </p>
        <button
          type="button"
          onClick={place}
          disabled={pending || !checkout.acceptingOrders}
          className="btn btn-primary mt-3 w-full"
        >
          {pending ? "Placing order…" : "Place order"}
        </button>
        {!checkout.acceptingOrders && (
          <p className="mt-2 text-[0.875rem] text-warning">
            Online ordering is paused right now.
          </p>
        )}
        {tried && missing.length > 0 && (
          <p role="alert" className="mt-2 text-[0.875rem] text-danger">
            To place your order, please add: {missing.join(", ")}.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[0.875rem] text-danger">
            {error}
          </p>
        )}
        <p className="mt-3 text-[0.8125rem] text-warmgray">
          Payment is collected by our staff when you receive your order. Cash
          only for now.
        </p>
      </div>
    </div>
  );
}
