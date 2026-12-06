"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { createCounterOrder, type CounterOrderResult } from "@/app/actions/owner";
import { addLine, estimate, setQuantity, type CounterLine, type CounterSource } from "@/lib/counter-order";
import { formatPeso } from "@/lib/format";

export type PickItem = {
  id: string;
  name: string;
  category: string;
  categoryOrder: number;
  basePrice: number | null;
  available: boolean;
  soldOut: boolean;
  variants: { id: string; name: string; price: number }[];
};

type Props = {
  items: PickItem[];
  serviceFee: number;
  orderTypes: ("pickup" | "dine_in")[];
  paymentMethods: ("cash" | "gcash")[];
  paused: boolean;
};

const TYPE_LABEL = { pickup: "Takeaway / pickup", dine_in: "Dine-in" } as const;

function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={name}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-full border px-4 text-[0.9375rem] transition-colors duration-150 ${value === o.value ? "border-espresso bg-espresso text-ivory" : "border-beige hover:border-espresso"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function NewOrderForm({ items, serviceFee, orderTypes, paymentMethods, paused }: Props) {
  const [source, setSource] = useState<CounterSource>("walk_in");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderType, setOrderType] = useState(orderTypes[0]);
  const [lines, setLines] = useState<CounterLine[]>([]);
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState(paymentMethods[0] ?? "cash");
  const [paidNow, setPaidNow] = useState(true);
  const [cash, setCash] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [acceptNow, setAcceptNow] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<CounterOrderResult | null>(null);
  const [pending, start] = useTransition();

  const sum = estimate(lines, serviceFee);
  const cashNum = cash === "" ? null : Number(cash);
  const shortBy = method === "cash" && paidNow && cashNum !== null && cashNum < sum.total ? sum.total - cashNum : 0;
  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const hit = items.filter((i) => !q || `${i.name} ${i.category}`.toLowerCase().includes(q));
    const map = new Map<string, PickItem[]>();
    hit.forEach((i) => map.set(i.category, [...(map.get(i.category) ?? []), i]));
    return [...map.entries()];
  }, [items, search]);

  function reset() {
    setDone(null); setName(""); setPhone(""); setLines([]); setCash(""); setReference(""); setNote(""); setError(null); setSearch("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!lines.length) return setError("Add at least one item.");
    if (shortBy > 0) return setError(`The cash received is ${formatPeso(shortBy)} short of the total.`);
    start(async () => {
      const res = await createCounterOrder({
        source, name, phone, orderType, paymentMethod: method, paidNow, note, acceptNow,
        items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
        amountReceived: method === "cash" && paidNow ? cashNum ?? null : null,
        reference: method === "gcash" && paidNow ? reference : "",
      });
      if (!res.ok) return setError(res.error);
      setDone(res.data!);
    });
  }

  if (done) {
    return (
      <section className="panel max-w-xl p-6" aria-live="polite">
        <p className="text-[0.875rem] font-medium text-success">Order saved</p>
        <h2 className="mt-1 text-[1.75rem] tabular">{done.orderNumber}</h2>
        <dl className="mt-4 grid grid-cols-2 gap-y-2 text-[0.9375rem]">
          <dt className="text-warmgray">Total</dt><dd className="tabular text-right font-semibold">{formatPeso(done.total)}</dd>
          {done.change !== null && <><dt className="text-warmgray">Change to give</dt><dd className="tabular text-right font-semibold">{formatPeso(done.change)}</dd></>}
        </dl>
        {done.warning && <p role="alert" className="mt-4 rounded-sm bg-[#fbf3e3] p-3 text-[0.9375rem] text-warning">{done.warning}</p>}
        <p className="mt-4 text-[0.9375rem] text-warmgray">It is on the order board and in Orders, Transactions and Reports like any other order.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={reset}>Take another order</button>
          <Link href={`/owner/orders/${done.orderId}`} className="btn btn-secondary">Open the order</Link>
          <Link href="/owner/board" className="btn btn-quiet">Order board</Link>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="space-y-6">
        <section className="panel p-5" aria-labelledby="no-cust">
          <h2 id="no-cust" className="text-[1.375rem]">Customer</h2>
          <div className="mt-4 space-y-4">
            <Choice name="Where the order came from" value={source} onChange={setSource}
              options={[{ value: "walk_in", label: "Walk-in" }, { value: "phone", label: "Phone call" }]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="no-name" className="field-label">Name</label>
                <input id="no-name" className="input min-h-11" required minLength={2} maxLength={120} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="no-phone" className="field-label">Contact number</label>
                <input id="no-phone" className="input tabular min-h-11" required inputMode="tel" maxLength={20} placeholder="09XX XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <p className="field-hint">Needed for every order. It also groups the customer&apos;s visits.</p>
              </div>
            </div>
            {orderTypes.length > 1 && (
              <Choice name="Order type" value={orderType} onChange={setOrderType} options={orderTypes.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
            )}
          </div>
        </section>

        <section className="panel p-5" aria-labelledby="no-items">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="no-items" className="text-[1.375rem]">Items</h2>
            <div className="w-full sm:w-64">
              <label htmlFor="no-search" className="sr-only">Find an item</label>
              <input id="no-search" type="search" className="input min-h-11 py-2" placeholder="Find an item" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          {groups.length === 0 ? (
            <p className="mt-4 text-warmgray">{items.length ? `No item matches “${search}”.` : "No items can be ordered yet. Approve prices in Menu first."}</p>
          ) : (
            <div className="mt-4 space-y-5">
              {groups.map(([cat, list]) => (
                <div key={cat}>
                  <h3 className="text-[0.8125rem] font-medium uppercase tracking-wide text-warmgray">{cat}</h3>
                  <ul className="mt-2 divide-y divide-beige">
                    {list.map((it) => (
                      <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className={`min-w-0 font-medium ${it.available ? "" : "text-warmgray"}`}>
                          {it.name}{it.soldOut && <span className="ml-2 text-[0.8125rem] font-normal text-danger">Sold out</span>}
                        </span>
                        <span className="flex flex-wrap justify-end gap-1.5">
                          {it.variants.length ? it.variants.map((v) => (
                            <button key={v.id} type="button" disabled={!it.available}
                              aria-label={`Add ${it.name}, ${v.name}, ${formatPeso(v.price)}`}
                              onClick={() => setLines((l) => addLine(l, { productId: it.id, variantId: v.id, name: it.name, variantName: v.name, unitPrice: v.price }))}
                              className="min-h-11 rounded-full border border-beige px-3 text-[0.875rem] hover:border-espresso hover:bg-cream disabled:opacity-40">
                              {v.name} <span className="tabular text-warmgray">{formatPeso(v.price)}</span>
                            </button>
                          )) : (
                            <button type="button" disabled={!it.available || it.basePrice === null}
                              aria-label={`Add ${it.name}, ${formatPeso(it.basePrice)}`}
                              onClick={() => setLines((l) => addLine(l, { productId: it.id, variantId: null, name: it.name, variantName: null, unitPrice: it.basePrice ?? 0 }))}
                              className="min-h-11 rounded-full border border-beige px-3 text-[0.875rem] hover:border-espresso hover:bg-cream disabled:opacity-40">
                              Add <span className="tabular text-warmgray">{formatPeso(it.basePrice)}</span>
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className="panel p-5 lg:sticky lg:top-6" aria-labelledby="no-sum">
        <h2 id="no-sum" className="text-[1.375rem]">Order summary</h2>
        {lines.length === 0 ? (
          <p className="mt-3 rounded-sm border border-dashed border-beige p-4 text-center text-[0.9375rem] text-warmgray">Tap an item to add it.</p>
        ) : (
          <ul className="mt-3 divide-y divide-beige" aria-label="Items in this order">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="text-[0.8125rem] text-warmgray">{l.variantName ? `${l.variantName} · ` : ""}<span className="tabular">{formatPeso(l.unitPrice)}</span></p>
                </div>
                <div className="flex items-center" role="group" aria-label={`Quantity of ${l.name}${l.variantName ? `, ${l.variantName}` : ""}`}>
                  <button type="button" className="grid size-11 place-items-center rounded-full text-lg hover:bg-cream" aria-label="One less"
                    onClick={() => setLines((x) => setQuantity(x, l.key, l.quantity - 1))}>−</button>
                  <span className="w-6 text-center tabular" aria-live="polite">{l.quantity}</span>
                  <button type="button" className="grid size-11 place-items-center rounded-full text-lg hover:bg-cream" aria-label="One more"
                    onClick={() => setLines((x) => setQuantity(x, l.key, l.quantity + 1))}>+</button>
                </div>
                <span className="w-20 text-right tabular text-[0.9375rem]">{formatPeso(l.unitPrice * l.quantity)}</span>
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-3 space-y-1 border-t hairline pt-3 text-[0.9375rem]">
          <div className="flex justify-between"><dt className="text-warmgray">Subtotal · {sum.items} item{sum.items === 1 ? "" : "s"}</dt><dd className="tabular">{formatPeso(sum.subtotal)}</dd></div>
          {sum.fees > 0 && <div className="flex justify-between"><dt className="text-warmgray">Service fee</dt><dd className="tabular">{formatPeso(sum.fees)}</dd></div>}
          <div className="flex justify-between text-[1.125rem] font-semibold"><dt>Total</dt><dd className="tabular">{formatPeso(sum.total)}</dd></div>
        </dl>
        <p className="mt-1 text-[0.8125rem] text-warmgray">The system checks the final total from the approved menu prices.</p>

        <fieldset className="mt-5 space-y-3">
          <legend className="field-label">Payment</legend>
          {paymentMethods.length > 1 && (
            <Choice name="Payment method" value={method} onChange={setMethod}
              options={paymentMethods.map((m) => ({ value: m, label: m === "cash" ? "Cash" : "GCash" }))} />
          )}
          <Choice name="Payment status" value={paidNow ? "paid" : "unpaid"} onChange={(v) => setPaidNow(v === "paid")}
            options={[{ value: "paid", label: "Paid now" }, { value: "unpaid", label: "Pay later" }]} />
          {paidNow && method === "cash" && (
            <div>
              <label htmlFor="no-cash" className="field-label text-[0.875rem]">Cash received</label>
              <input id="no-cash" type="number" min="0" step="0.01" inputMode="decimal" className="input tabular min-h-11" placeholder={sum.total ? sum.total.toFixed(2) : "0.00"}
                value={cash} onChange={(e) => setCash(e.target.value)} />
              <p className={`field-hint ${shortBy > 0 ? "text-danger" : ""}`}>
                {shortBy > 0 ? `${formatPeso(shortBy)} short` : cashNum !== null && cashNum > sum.total && sum.total > 0 ? `Change: ${formatPeso(cashNum - sum.total)}` : "Leave empty if they paid the exact amount."}
              </p>
            </div>
          )}
          {paidNow && method === "gcash" && (
            <div>
              <label htmlFor="no-ref" className="field-label text-[0.875rem]">GCash reference number</label>
              <input id="no-ref" className="input tabular min-h-11" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} required />
              <p className="field-hint">Check the money arrived before marking it paid.</p>
            </div>
          )}
        </fieldset>

        <div className="mt-4">
          <label htmlFor="no-note" className="field-label text-[0.875rem]">Note for the kitchen <span className="font-normal text-warmgray">(optional)</span></label>
          <input id="no-note" className="input min-h-11" maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Less sugar, for 3pm" />
        </div>
        <label className="mt-4 flex min-h-11 items-center gap-3 text-[0.9375rem]">
          <input type="checkbox" checked={acceptNow} onChange={(e) => setAcceptNow(e.target.checked)} />
          Accept it now (skips “Waiting” on the board)
        </label>

        {error && <p role="alert" className="mt-3 text-[0.9375rem] text-danger">{error}</p>}
        <button type="submit" className="btn btn-primary mt-4 min-h-12 w-full" disabled={pending || paused || lines.length === 0}>
          {pending ? "Saving…" : lines.length ? `Save order · ${formatPeso(sum.total)}` : "Save order"}
        </button>
      </aside>
    </form>
  );
}
