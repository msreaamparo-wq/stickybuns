import Image from "next/image";

// The single-line logo, served as static SVG files from /public/brand (cached by the browser
// once for every page) instead of being repeated inline in each page's HTML.
const VIEW_W = 844;
const VIEW_H = 187;

type Tone = "light" | "dark";
const FILE: Record<Tone, string> = {
  light: "/brand/logo-secondary.svg",
  dark: "/brand/logo-secondary-reversed.svg",
};

/** "Stickybuns Cafe" in one line. `light` for light backgrounds, `dark` for dark ones. */
export function BrandLogo({
  height = 34,
  tone = "light",
  className = "",
  priority = false,
}: {
  height?: number;
  tone?: Tone;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={FILE[tone]}
      alt="Stickybuns Cafe"
      height={height}
      width={Math.round((height * VIEW_W) / VIEW_H)}
      className={className}
      priority={priority}
      unoptimized
    />
  );
}
