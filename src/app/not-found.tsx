import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="container-cafe py-24">
      <h1 className="text-5xl">Page not found</h1>
      <p className="mt-4 max-w-lg text-warmgray">The page you&apos;re looking for has moved or doesn&apos;t exist.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary">
          Go to the homepage
        </Link>
        <Link href="/menu" className="btn btn-secondary">
          See the menu
        </Link>
      </div>
    </div>
  );
}
