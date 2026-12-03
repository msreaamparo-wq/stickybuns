/**
 * Simple line drawings shown in place of a product photo until the owner uploads a real one.
 * They describe the category (a cup, a frappe glass, a croissant, a slice of cake), never a
 * specific product, so they cannot be mistaken for photos of the café's food.
 */
export type ArtKind = "coffee" | "frappe" | "barista" | "pastry" | "cake";

export function artKindFor(categoryName?: string | null): ArtKind {
  const n = (categoryName ?? "").toLowerCase();
  if (n.includes("frap")) return "frappe";
  if (n.includes("barista") || n.includes("special")) return "barista";
  if (n.includes("pastr") || n.includes("food") || n.includes("bread")) return "pastry";
  if (n.includes("cake") || n.includes("dessert")) return "cake";
  return "coffee";
}

const PATHS: Record<ArtKind, React.ReactNode> = {
  coffee: (
    <>
      <path d="M22 40h40v14a16 16 0 0 1-16 16h-8a16 16 0 0 1-16-16V40Z" />
      <path d="M62 45h4a7 7 0 0 1 0 14h-5" />
      <path d="M16 76h52" />
      <path d="M34 22c-2 4 2 6 0 10M44 20c-2 4 2 6 0 10" />
    </>
  ),
  frappe: (
    <>
      <path d="M26 34h32l-4 40H30l-4-40Z" />
      <path d="M24 34c0-8 8-12 18-12s18 4 18 12" />
      <path d="M48 22l6-12h6" />
      <path d="M29 48h26" />
    </>
  ),
  barista: (
    <>
      <path d="M18 42h48v6a24 24 0 0 1-24 24 24 24 0 0 1-24-24v-6Z" />
      <path d="M12 76h60" />
      <path d="M42 46c-5 0-8 3-8 6 0 4 4 7 8 10 4-3 8-6 8-10 0-3-3-6-8-6Z" />
    </>
  ),
  pastry: (
    <>
      <path d="M12 58c4-14 16-24 30-24s26 10 30 24c-6 6-14 8-30 8s-24-2-30-8Z" />
      <path d="M30 37l6 27M42 34v32M54 37l-6 27" />
    </>
  ),
  cake: (
    <>
      <path d="M14 70h56V48L14 36v34Z" />
      <path d="M14 36l40-14 16 26" />
      <path d="M14 54h56" />
      <path d="M44 18v-6" />
    </>
  ),
};

export function MenuArt({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 84 84"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[kind]}
    </svg>
  );
}
