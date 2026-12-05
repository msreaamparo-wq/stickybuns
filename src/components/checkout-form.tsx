"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/orders";
import {
  cart,
  cartSubtotal,
  setOrderMethod,
  useCart,
  useOrderMethod,
} from "@/lib/cart";
import {
  formatPeso,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
} from "@/lib/format";
import { saveRecentOrder, trackingPath } from "@/lib/recent-orders";
import type { OrderType, PaymentMethod } from "@/lib/types";
import type { PickupDay } from "@/lib/pickup-slots";

type Props = {
  orderTypes: OrderType[];
  paymentMethods: PaymentMethod[];
  serviceFee: number;
  acceptingOrders: boolean;
  gcash: { name: string; number: string } | null;
  prefill: { name: string; phone: string };
  signedIn: boolean;
  deliveryFee: number;
  deliveryArea: string | null;
  pickupDays: PickupDay[];
};

const ORDER_TYPE_HINT: Record<OrderType, string> = {
  pickup: "Collect at the counter when it's ready.",
  dine_in: "We'll bring it to you.",
  delivery: "Brought to your address.",
};

export function CheckoutForm({
  orderTypes,
  paymentMethods,
  serviceFee,
  acceptingOrders,
  gcash,
  prefill,
  signedIn,
  deliveryFee,
  deliveryArea,
  pickupDays,
}: Props) {
  const items = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // The method chosen in the "How would you like to order?" dialog carries over here.
  const stored = useOrderMethod();
  const [picked, setPicked] = useState<OrderType | null>(null);
  const orderType: OrderType =
    picked ??
    (stored && orderTypes.includes(stored)
      ? stored
      : (orderTypes[0] ?? "pickup"));
  const setOrderType = (t: OrderType) => {
    setPicked(t);
    setOrderMethod(t);
  };
  const [payment, setPayment] = useState<PaymentMethod>(
    paymentMethods[0] ?? "cash",
  );
  const subtotal = cartSubtotal(items);
  const deliveryCharge = orderType === "delivery" ? deliveryFee : 0;

  if (items.length === 0) {
    return (
      <div className="border-y hairline py-20 text-center">
        <p className="display text-3xl">Your cart is empty</p>
        <Link href="/menu" className="btn btn-primary mt-8">
          Browse the menu
        </Link>
      </div>
    );
  }

  function submit(form: FormData) {
    setError(null);
    start(async () => {
      const res = await placeOrder({
        items: items.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
          instructions: l.instructions,
        })),
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        orderType,
        tableNumber: String(form.get("table") ?? ""),
        paymentMethod: payment,
        instructions: String(form.get("instructions") ?? ""),
        deliveryAddress: String(form.get("address") ?? ""),
        pickupAt:
          orderType === "pickup" ? String(form.get("pickupAt") ?? "") : "",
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

  return (
    <form action={submit} className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-10">
        {!acceptingOrders && (
          <p
            role="alert"
            className="rounded-sm border border-warning/30 bg-[#f8efdc] px-4 py-3 text-warning"
          >
            Online ordering is paused right now. Please call the café to order.
          </p>
        )}

        <fieldset>
          <legend className="display text-2xl">Your details</legend>
          {!signedIn && (
            <p className="mt-1 text-[0.9375rem] text-warmgray">
              No account needed.{" "}
              <Link href="/customer/login?next=/checkout" className="link">
                Sign in
              </Link>{" "}
              to keep this order in your history.
            </p>
          )}
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="field-label">
                Name
              </label>
              <input
                id="name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                defaultValue={prefill.name}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="phone" className="field-label">
                Contact number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                defaultValue={prefill.phone}
                placeholder="0917 123 4567"
                className="input"
              />
              <p className="field-hint">
                So the café can reach you about this order.
              </p>
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="display text-2xl">How would you like it?</legend>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {orderTypes.map((t) => (
              <label
                key={t}
                className={`flex cursor-pointer gap-3 rounded-xs border p-4 transition-colors duration-200 ${
                  orderType === t
                    ? "border-espresso bg-cream/60"
                    : "hairline hover:border-caramel-soft"
                }`}
              >
                <input
                  type="radio"
                  name="orderType"
                  value={t}
                  checked={orderType === t}
                  onChange={() => setOrderType(t)}
                  className="mt-1 accent-[#3a2419]"
                />
                <span>
                  <span className="block font-semibold">
                    {ORDER_TYPE_LABEL[t]}
                  </span>
                  <span className="block text-[0.9375rem] text-warmgray">
                    {ORDER_TYPE_HINT[t]}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {orderType === "pickup" && pickupDays.length > 0 && (
            <div className="mt-5 max-w-sm">
              <label htmlFor="pickupAt" className="field-label">
                Pickup time
              </label>
              <select
                id="pickupAt"
                name="pickupAt"
                className="input"
                defaultValue=""
              >
                <option value="">As soon as possible</option>
                {pickupDays.map((d) => (
                  <optgroup key={d.label} label={d.label}>
                    {d.slots.map((s) => (
                      <option key={s.iso} value={s.iso}>
                        {d.label}, {s.time}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className="field-hint">
                Times are within the café&apos;s opening hours.
              </p>
            </div>
          )}
          {orderType === "delivery" && (
            <div className="mt-5">
              <label htmlFor="address" className="field-label">
                Delivery address
              </label>
              <textarea
                id="address"
                name="address"
                required
                minLength={10}
                maxLength={300}
                rows={3}
                autoComplete="street-address"
                className="input"
                placeholder="House number, street or purok, barangay, and a landmark"
              />
              <p className="field-hint">
                {deliveryArea ? `The café delivers to ${deliveryArea}. ` : ""}
                They will call the number above if they need directions.
              </p>
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend className="display text-2xl">Payment</legend>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {paymentMethods.map((m) => (
              <label
                key={m}
                className={`flex cursor-pointer gap-3 rounded-xs border p-4 transition-colors duration-200 ${
                  payment === m
                    ? "border-espresso bg-cream/60"
                    : "hairline hover:border-caramel-soft"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={m}
                  checked={payment === m}
                  onChange={() => setPayment(m)}
                  className="mt-1 accent-[#3a2419]"
                />
                <span>
                  <span className="block font-semibold">
                    {PAYMENT_METHOD_LABEL[m]}
                  </span>
                  <span className="block text-[0.9375rem] text-warmgray">
                    {m === "cash"
                      ? orderType === "delivery"
                        ? "Pay in cash when your order arrives."
                        : "Pay at the counter."
                      : "Send to the café's GCash. Staff confirm it before marking it paid."}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {payment === "gcash" && gcash && (
            <p className="mt-4 rounded-xs bg-cream/70 px-4 py-3 text-[0.9375rem]">
              GCash: <strong>{gcash.name}</strong> ·{" "}
              <span className="tabular">{gcash.number}</span>. Keep your
              reference number.
            </p>
          )}
        </fieldset>

        <div>
          <label htmlFor="instructions" className="field-label">
            Special instructions{" "}
            <span className="font-normal text-warmgray">(optional)</span>
          </label>
          <textarea
            id="instructions"
            name="instructions"
            maxLength={500}
            rows={3}
            className="input"
            placeholder="Allergies, or anything the café should know"
          />
        </div>
      </div>

      <aside
        className="panel h-fit p-6 lg:sticky lg:top-28"
        aria-label="Order summary"
      >
        <h2 className="text-2xl">Your order</h2>
        <ul className="mt-5 space-y-3 text-[0.9375rem]">
          {items.map((l) => (
            <li key={l.key} className="flex justify-between gap-4">
              <span>
                <span className="tabular">{l.quantity}×</span> {l.name}
                {l.variantName && (
                  <span className="text-warmgray"> · {l.variantName}</span>
                )}
                {l.instructions && (
                  <span className="block text-[0.8125rem] text-warmgray">
                    “{l.instructions}”
                  </span>
                )}
              </span>
              <span className="tabular shrink-0">
                {formatPeso(l.unitPrice * l.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t hairline pt-4 text-[0.9375rem]">
          <div className="flex justify-between">
            <dt className="text-warmgray">Subtotal</dt>
            <dd className="tabular">{formatPeso(subtotal)}</dd>
          </div>
          {serviceFee > 0 && (
            <div className="flex justify-between">
              <dt className="text-warmgray">Service fee</dt>
              <dd className="tabular">{formatPeso(serviceFee)}</dd>
            </div>
          )}
          {deliveryCharge > 0 && (
            <div className="flex justify-between">
              <dt className="text-warmgray">Delivery fee</dt>
              <dd className="tabular">{formatPeso(deliveryCharge)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-2 text-lg font-semibold">
            <dt>Total</dt>
            <dd className="tabular">
              {formatPeso(subtotal + serviceFee + deliveryCharge)}
            </dd>
          </div>
        </dl>
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xs border border-danger/30 bg-[#f8e8e5] px-3 py-2 text-[0.9375rem] text-danger"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary mt-6 w-full"
          disabled={pending || !acceptingOrders}
        >
          {pending ? "Placing order…" : "Place order"}
        </button>
        <p className="mt-3 text-[0.8125rem] text-warmgray">
          The café checks prices and availability when you place the order.
        </p>
      </aside>
    </form>
  );
}
