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
            <svg width="72" height="72" viewBox="0 0 256 256">
              <path d="M135.14 70.52 L135.98 69.64 L136.82 68.33 L137.41 66.83 L137.70 65.21 L137.70 63.50 L137.38 61.75 L136.74 60.03 L135.79 58.37 L134.53 56.84 L132.98 55.48 L131.17 54.35 L129.13 53.48 L126.90 52.92 L124.53 52.70 L122.06 52.85 L119.57 53.38 L117.09 54.31 L114.71 55.64 L112.48 57.36 L110.47 59.46 L108.72 61.90 L107.31 64.64 L106.29 67.65 L105.69 70.87 L105.55 74.23 L105.90 77.67 L106.77 81.11 L108.15 84.49 L110.04 87.71 L112.43 90.71 L115.29 93.40 L118.58 95.72 L122.25 97.60 L126.24 98.98 L130.48 99.80 L134.89 100.02 L139.38 99.62 L143.87 98.57 L148.26 96.86 L152.46 94.52 L156.36 91.55 L159.89 87.99 L162.95 83.90 L165.46 79.33 L167.34 74.37 L168.55 69.10 L169.01 63.60 L168.71 58.00 L167.61 52.38 L165.72 46.88 L163.03 41.60 L159.58 36.66 L155.42 32.16 L150.58 28.22 L145.17 24.92 L139.25 22.36 L132.93 20.62 L126.33 19.75 L119.56 19.79 L112.76 20.79 L106.06 22.74 L99.59 25.64 L93.49 29.45 L87.89 34.14 L82.92 39.64 L78.69 45.86 L75.30 52.70 L72.85 60.04 L71.38 68.21 L72.05 76.65 L74.33 84.13 L78.06 90.73 L82.91 96.39 L88.61 101.19 L94.80 105.53 L101.39 109.59 L108.38 113.28 L115.64 116.69 L123.02 119.89 L130.39 122.96 L137.61 125.94 L144.53 128.90 L151.00 131.89 L156.88 134.92 L162.03 138.03 L166.36 141.21 L169.84 144.44 L172.53 147.79 L174.58 151.45 L176.07 155.80 L176.92 161.43 L177.11 170.07 L176.58 178.04 L175.36 185.28 L173.50 191.86 L171.02 197.84 L167.96 203.25 L164.24 208.04 L159.77 211.96 L154.92 215.28 L149.74 218.02 L144.28 220.18 L138.62 221.76 L132.83 222.77 L127.01 223.21 L119.85 223.07 L112.95 222.29 L106.33 220.90 L100.03 218.94 L94.06 216.43 L88.47 213.42 L83.30 209.92 L78.57 205.98 L74.32 201.63 L70.42 196.68 L62.46 202.63 L66.42 208.20 L71.17 213.57 L76.50 218.48 L82.38 222.90 L88.77 226.77 L95.63 230.06 L102.92 232.74 L110.61 234.75 L118.65 236.07 L126.97 236.64 L134.16 236.46 L141.35 235.58 L148.50 233.96 L155.53 231.57 L162.35 228.39 L168.88 224.38 L175.02 219.52 L180.98 214.05 L186.51 207.68 L191.40 200.32 L195.53 191.98 L198.79 182.68 L201.04 172.43 L202.20 161.17 L201.71 151.27 L199.37 141.90 L195.33 133.50 L189.93 126.28 L183.57 120.25 L176.55 115.30 L169.11 111.24 L161.40 107.91 L153.53 105.14 L145.60 102.80 L137.72 100.75 L129.99 98.88 L122.53 97.08 L115.44 95.24 L108.84 93.25 L102.84 91.05 L97.68 88.37 L93.54 85.21 L90.30 81.79 L87.94 78.04 L86.39 73.71 L85.72 68.71 L86.53 63.31 L88.14 57.72 L90.47 52.46 L93.47 47.64 L97.06 43.33 L101.15 39.61 L105.66 36.53 L110.48 34.13 L115.51 32.45 L120.66 31.49 L125.81 31.25 L130.87 31.73 L135.74 32.87 L140.34 34.66 L144.58 37.02 L148.38 39.90 L151.70 43.22 L154.48 46.91 L156.68 50.89 L158.28 55.05 L159.27 59.32 L159.66 63.60 L159.44 67.82 L158.66 71.89 L157.34 75.73 L155.54 79.29 L153.31 82.49 L150.71 85.28 L147.81 87.64 L144.68 89.52 L141.39 90.92 L138.01 91.82 L134.63 92.23 L131.30 92.16 L128.10 91.64 L125.09 90.69 L122.31 89.37 L119.82 87.72 L117.65 85.78 L115.83 83.63 L114.38 81.30 L113.31 78.88 L112.62 76.40 L112.30 73.94 L112.34 71.55 L112.71 69.26 L113.38 67.14 L114.31 65.22 L115.46 63.52 L116.79 62.08 L118.26 60.90 L119.80 59.99 L121.38 59.35 L122.96 58.98 L124.48 58.86 L125.92 58.97 L127.24 59.27 L128.41 59.75 L129.42 60.35 L130.25 61.06 L130.90 61.82 L131.36 62.60 L131.66 63.36 L131.80 64.08 L131.81 64.72 L131.72 65.26 L131.56 65.69 L131.37 66.00 L130.95 66.40 Z M127.46 68.46 a5.58 5.58 0 1 0 11.17 0 a5.58 5.58 0 1 0 -11.17 0 Z M58.28 199.65 a8.16 8.16 0 1 0 16.31 0 a8.16 8.16 0 1 0 -16.31 0 Z" fill="#9a5b22" />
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
