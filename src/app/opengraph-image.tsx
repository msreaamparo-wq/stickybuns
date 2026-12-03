import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Social preview shown when the site is shared on Facebook, Messenger and others.
export const alt = "Stickybuns Cafe, Guindulman, Bohol. Freshly baked. Always delightful.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = join(process.cwd(), "assets/og-fonts");

export default async function Image() {
  const [caslon, figtree] = await Promise.all([
    readFile(join(fontDir, "libre-caslon-display-latin-400-normal.woff")),
    readFile(join(fontDir, "figtree-latin-500-normal.woff")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fbf7f0", color: "#3a2419", padding: 80 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="64" height="64" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="15" fill="#9a5b22" />
              <path
                d="M16 16.2a1.6 1.6 0 0 1 1.6 1.6 3.2 3.2 0 0 1-3.2 3.2 4.8 4.8 0 0 1-4.8-4.8 6.4 6.4 0 0 1 6.4-6.4 8 8 0 0 1 8 8"
                fill="none"
                stroke="#fbf7f0"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span style={{ fontFamily: "Figtree", fontSize: 30, color: "#6f655c" }}>Café and bakery in Guindulman, Bohol</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "Caslon", fontSize: 132, lineHeight: 1 }}>Stickybuns Cafe</span>
            <span style={{ fontFamily: "Caslon", fontSize: 54, color: "#9a5b22", marginTop: 24 }}>Freshly baked. Always delightful.</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Figtree", fontSize: 28, color: "#6f655c" }}>
            <span>Coffee, pastries and cakes</span>
            <span>Order online for pickup or dine-in</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Caslon", data: caslon, style: "normal", weight: 400 },
        { name: "Figtree", data: figtree, style: "normal", weight: 500 },
      ],
    },
  );
}
