"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setProductFlags } from "@/app/actions/owner";

/**
 * Quick controls for one menu item.
 * - "Available today" is the sold-out switch: the item stays on the menu but can't be ordered.
 * - "Hide from menu" (in the More menu) takes the item off the website entirely.
 */
export function MenuRowToggles({ id, name, published, approved, available }: {
  id: string; name: string; published: boolean; approved: boolean; available: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [on, setOn] = useOptimistic(available);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [menuOpen]);

  const run = (flags: Parameters<typeof setProductFlags>[1], before?: () => void) =>
    start(async () => {
      before?.();
      setError(null);
      const res = await setProductFlags(id, flags);
      if (!res.ok) setError(res.error);
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-2">
      <button type="button" role="switch" aria-checked={on} disabled={pending}
        aria-label={`${name}: available today`}
        onClick={() => { const next = !on; run({ is_available: next }, () => setOn(next)); }}
        className="group inline-flex min-h-11 items-center gap-2.5 rounded-full px-2 text-[0.875rem] font-medium hover:bg-cream disabled:opacity-60">
        <span aria-hidden="true" className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 ${on ? "justify-end bg-success" : "justify-start bg-beige"}`}>
          <span className="block size-5 rounded-full bg-white shadow-sm" />
        </span>
        <span className={`w-[4.75rem] text-left ${on ? "text-success" : "text-danger"}`}>{on ? "Available" : "Sold out"}</span>
      </button>
      <div className="relative" ref={menuRef}>
        <button type="button" aria-haspopup="menu" aria-expanded={menuOpen} aria-label={`More actions for ${name}`}
          onClick={() => setMenuOpen((v) => !v)}
          className="grid size-11 place-items-center rounded-full text-warmgray hover:bg-cream hover:text-espresso">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </button>
        {menuOpen && (
          <div role="menu" className="absolute right-0 z-20 mt-1 w-60 rounded-sm border hairline bg-ivory p-1 shadow-lg">
            <Link role="menuitem" href={`/owner/menu/${id}`} className="block rounded-xs px-3 py-2.5 text-[0.9375rem] hover:bg-cream">Edit item</Link>
            <button role="menuitem" type="button" disabled={pending}
              className="block w-full rounded-xs px-3 py-2.5 text-left text-[0.9375rem] hover:bg-cream"
              onClick={() => { setMenuOpen(false); run({ is_published: !published }); }}>
              {published ? "Hide from menu" : approved ? "Show on menu" : "Show as “price to confirm”"}
              <span className="block text-[0.8125rem] text-warmgray">{published ? "Takes it off the website" : "Puts it back on the website"}</span>
            </button>
          </div>
        )}
      </div>
      {error && <p role="alert" className="basis-full text-right text-[0.8125rem] text-danger">{error}</p>}
    </div>
  );
}
