"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setProductFlags } from "@/app/actions/owner";

export function MenuRowToggles({ id, published, approved, available }: { id: string; published: boolean; approved: boolean; available: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (flags: Parameters<typeof setProductFlags>[1]) =>
    start(async () => {
      setError(null);
      const res = await setProductFlags(id, flags);
      if (!res.ok) setError(res.error);
      router.refresh();
    });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {approved ? (
          <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => run({ is_published: !published })}>
            {published ? "Unpublish" : "Publish"}
          </button>
        ) : (
          <span className="text-[0.875rem] text-warmgray">Approve the price to publish</span>
        )}
        <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => run({ is_available: !available })}>
          {available ? "Mark sold out" : "Mark available"}
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-[0.8125rem] text-danger">{error}</p>}
    </div>
  );
}
