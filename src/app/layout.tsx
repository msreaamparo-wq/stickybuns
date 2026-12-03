import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted (SIL Open Font License) so builds do not depend on reaching Google Fonts.
const caslon = localFont({
  src: "./fonts/libre-caslon-display-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-caslon",
  display: "swap",
});
const figtree = localFont({
  src: [
    { path: "./fonts/figtree-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/figtree-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/figtree-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Stickybuns Cafe Guindulman",
    template: "%s · Stickybuns Cafe",
  },
  description:
    "Coffee, pastries, cakes and desserts in Guindulman, Bohol. Browse the menu and order online for pickup or dine-in.",
};

export const viewport: Viewport = {
  themeColor: "#fbf7f0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${caslon.variable} ${figtree.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
