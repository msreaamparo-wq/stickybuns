// How online ordering works, in the order it happens. Numbered because it is a sequence.
const STEPS = [
  { title: "Browse the menu", body: "See drinks, pastries and cakes with their prices." },
  { title: "Add to your cart", body: "Pick a size, or hot or iced, where the item has options." },
  { title: "Review your order", body: "Change quantities and add a note, like less sugar." },
  { title: "Place the order", body: "Choose pickup or dine-in. No account needed." },
  { title: "Get updates", body: "Your order number shows when it is confirmed, being prepared and ready." },
];

export function OrderSteps({ heading = "How ordering works", id = "order-steps" }: { heading?: string; id?: string }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]">
        {heading}
      </h2>
      <ol className="mt-10 grid gap-x-8 gap-y-8 border-t hairline pt-8 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((s, i) => (
          <li key={s.title} className="reveal-step" style={{ "--i": i } as React.CSSProperties}>
            <span className="display tabular block text-[2.25rem] leading-none text-caramel-soft" aria-hidden="true">
              {i + 1}
            </span>
            <p className="mt-4 font-semibold">{s.title}</p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-warmgray">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
