/**
 * The Stickybuns mark: a cinnamon-roll spiral on a caramel bun.
 * Kept as one small SVG so the header, footer and favicon all share it.
 */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="15" fill="#9a5b22" />
      <path
        d="M16 16.2a1.6 1.6 0 0 1 1.6 1.6 3.2 3.2 0 0 1-3.2 3.2 4.8 4.8 0 0 1-4.8-4.8 6.4 6.4 0 0 1 6.4-6.4 8 8 0 0 1 8 8"
        fill="none"
        stroke="#fbf7f0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
