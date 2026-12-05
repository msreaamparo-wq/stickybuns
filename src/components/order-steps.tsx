// How online ordering works, in the order it happens. Numbered because it is a sequence.
const STEPS = [
  {
    title: "Browse the menu",
    body: "See drinks, pastries and cakes with their prices.",
  },
  {
    title: "Add to your cart",
    body: "Pick a size, or hot or iced, where the item has options.",
  },
  {
    title: "Review your order",
    body: "Change quantities and add a note, like less sugar.",
  },
  {
    title: "Place the order",
    body: "Choose how you'll get it. No account needed.",
  },
  {
    title: "Get updates",
    body: "Your order shows when it is confirmed, being prepared and ready.",
  },
];

/** `dark` is for the espresso band on the home page; the light version sits on cream pages. */
export function OrderSteps({
  heading = "How ordering works",
  id = "order-steps",
  dark = false,
}: {
  heading?: string;
  id?: string;
  dark?: boolean;
}) {
  return (
    <section aria-labelledby={id}>
      <h2
        id={id}
        className={`text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1] ${dark ? "text-ivory" : ""}`}
      >
        {heading}
      </h2>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className={`reveal-step rounded-[var(--radius-sm)] border p-5 ${dark ? "border-ivory/10 bg-ivory/[0.06]" : "border-beige/70 bg-[#fffdf9]"}`}
            style={{ "--i": i } as React.CSSProperties}
          >
            <span
              aria-hidden="true"
              className={`tabular flex h-10 w-10 items-center justify-center rounded-full text-[1rem] font-semibold ${dark ? "bg-caramel-soft text-chocolate" : "bg-cream text-caramel"}`}
            >
              {i + 1}
            </span>
            <p className={`mt-4 font-semibold ${dark ? "text-ivory" : ""}`}>
              {s.title}
            </p>
            <p
              className={`mt-1.5 text-[0.9375rem] leading-relaxed ${dark ? "text-cream/75" : "text-warmgray"}`}
            >
              {s.body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
