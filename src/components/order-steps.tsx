// How online ordering works, in the order it happens. Numbered because it is a sequence.
const STEPS = [
  { title: "Choose your items", body: "Pick drinks and pastries, with a size or hot or iced where the item has options." },
  { title: "Pickup or dine-in", body: "Collect at the counter, or have it brought to your table." },
  { title: "Place the order", body: "No account needed. Leave your name and phone so the café can reach you." },
  { title: "Follow your order", body: "You get an order number and can see when it is being prepared and ready." },
];

export function OrderSteps() {
  return (
    <section aria-labelledby="order-steps" className="border-y hairline py-8">
      <h2 id="order-steps" className="text-[1.5rem] leading-tight">
        How ordering works
      </h2>
      <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="display tabular text-[1.75rem] leading-none text-caramel" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed text-warmgray">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
