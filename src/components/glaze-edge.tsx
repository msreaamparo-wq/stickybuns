/**
 * A soft caramel "glaze" edge: a few drips hang from the top of a section, like icing on a sticky bun.
 * It is the one decorative signature on the homepage. Purely visual, hidden from screen readers.
 */
const DRIPS =
  "C1380 22 1372 46 1352 46C1332 46 1330 22 1290 22H1080C1040 22 1036 58 1012 58C988 58 986 22 946 22H700C664 22 660 38 642 38C624 38 622 22 586 22H360C322 22 318 52 296 52C274 52 272 22 234 22H0";

export function GlazeEdge({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-0 h-[40px] overflow-hidden sm:h-[58px] ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1440 58" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={`M0 0H1440V22${DRIPS}Z`} fill="#ecd9bd" />
        <path d={`M1440 22${DRIPS}`} fill="none" stroke="#c9945e" strokeOpacity="0.6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}
