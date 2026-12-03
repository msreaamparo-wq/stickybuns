"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-cafe py-24">
      <h1 className="text-5xl">This page didn&apos;t load</h1>
      <p className="mt-4 max-w-lg text-warmgray">
        We couldn&apos;t reach the café&apos;s system just now. Check your connection and try again.
      </p>
      <div className="mt-8 flex gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/" className="btn btn-secondary">
          Go to the homepage
        </Link>
      </div>
    </div>
  );
}
