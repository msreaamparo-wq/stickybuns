import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { PanelHeader } from "@/components/dashboard-shell";

export const metadata: Metadata = { title: "Activity log", robots: { index: false } };

const PAGE = 50;
const ENTITY_LABEL: Record<string, string> = {
  sb_orders: "Order", sb_products: "Menu item", sb_product_variants: "Menu option", sb_categories: "Category",
  sb_business_settings: "Settings", sb_gallery_images: "Gallery", sb_profiles: "Account",
};

function describe(details: unknown) {
  if (!details || typeof details !== "object") return "";
  const d = details as Record<string, unknown>;
  if (typeof d.order_number === "string") return [d.order_number, d.reason, d.amount && `PHP ${d.amount}`].filter(Boolean).join(" · ");
  const changed = Object.entries(d).filter(([, v]) => v && typeof v === "object" && "from" in (v as object));
  if (changed.length) return changed.slice(0, 4).map(([k, v]) => `${k}: ${JSON.stringify((v as { from: unknown }).from)} → ${JSON.stringify((v as { to: unknown }).to)}`).join("; ");
  if (typeof d.name === "string") return d.name;
  return "";
}

export default async function AuditLogs({ searchParams }: PageProps<"/owner/audit-logs">) {
  await requireRole(["owner"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const entity = typeof sp.entity === "string" && sp.entity in ENTITY_LABEL ? sp.entity : undefined;
  const supabase = await createClient();
  let q = supabase.from("sb_audit_logs").select("*", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (entity) q = q.eq("entity_type", entity);
  const [{ data, count, error }, { data: people }] = await Promise.all([q, supabase.from("sb_profiles").select("id, full_name, role")]);
  const who = new Map((people ?? []).map((p) => [p.id, `${p.full_name || "Unnamed"} (${p.role})`]));
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));

  return (
    <>
      <PanelHeader title="Activity log" />
      <p className="mb-4 max-w-2xl text-warmgray">Every change to orders, payments, the menu, settings and accounts is recorded here. Entries can&apos;t be edited or deleted.</p>
      <nav aria-label="Filter activity" className="mb-6 flex flex-wrap gap-1">
        <Link href="/owner/audit-logs" aria-current={!entity ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-xs px-3 text-[0.9375rem] ${!entity ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>Everything</Link>
        {Object.entries(ENTITY_LABEL).map(([k, l]) => (
          <Link key={k} href={`/owner/audit-logs?entity=${k}`} aria-current={entity === k ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-xs px-3 text-[0.9375rem] ${entity === k ? "bg-espresso text-ivory" : "hover:bg-cream"}`}>{l}</Link>
        ))}
      </nav>
      {error && <p role="alert" className="text-danger">{error.message}</p>}
      {!error && (data ?? []).length === 0 ? (
        <div className="rounded-sm border border-dashed border-beige p-10 text-center text-warmgray">
          <p className="font-medium text-espresso">{entity ? `No ${ENTITY_LABEL[entity].toLowerCase()} changes recorded` : "Nothing recorded yet"}</p>
          <p className="mt-1">{entity ? "Changes of this kind will appear here when someone makes one." : "Changes to orders, payments, the menu and settings will appear here."}</p>
          {entity && <Link href="/owner/audit-logs" className="btn btn-secondary btn-sm mt-4">Show everything</Link>}
        </div>
      ) : (
        <ol className="panel divide-y divide-beige" aria-label="Recorded changes, newest first">
          {(data ?? []).map((a) => (
            <li key={a.id} className="grid gap-x-4 gap-y-0.5 px-4 py-3 text-[0.9375rem] md:grid-cols-[11rem_12rem_minmax(0,1fr)]">
              <span className="tabular text-[0.8125rem] text-warmgray md:text-[0.9375rem] md:text-espresso">{formatDateTime(a.created_at)}</span>
              <span className="text-[0.8125rem] text-warmgray md:text-[0.9375rem] md:text-espresso">{a.user_id ? who.get(a.user_id) ?? "Customer or system" : "Customer or system"}</span>
              <span className="min-w-0">
                <span className="font-medium">{ENTITY_LABEL[a.entity_type] ?? a.entity_type} · {a.action.replace(":", " ")}</span>
                {describe(a.details) && <span className="block break-words text-[0.875rem] text-warmgray">{describe(a.details)}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-[0.9375rem]">
        <p className="tabular text-warmgray">Page {page} of {pages}</p>
        <div className="flex gap-2">
          {page > 1 && <Link className="btn btn-secondary btn-sm" href={`/owner/audit-logs?${new URLSearchParams({ ...(entity ? { entity } : {}), page: String(page - 1) })}`}>Previous</Link>}
          {page < pages && <Link className="btn btn-secondary btn-sm" href={`/owner/audit-logs?${new URLSearchParams({ ...(entity ? { entity } : {}), page: String(page + 1) })}`}>Next</Link>}
        </div>
      </nav>
    </>
  );
}
