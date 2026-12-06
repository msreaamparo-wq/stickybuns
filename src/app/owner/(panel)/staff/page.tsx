import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { PanelHeader } from "@/components/dashboard-shell";
import { CreateStaffForm, StaffRow } from "@/components/owner/staff-manager";

export const metadata: Metadata = { title: "Staff", robots: { index: false } };

export default async function OwnerStaff() {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const { data: staff } = await supabase.from("sb_profiles").select("*").eq("role", "staff").order("created_at");
  const ids = (staff ?? []).map((s) => s.id);
  const { data: activity } = ids.length
    ? await supabase.from("sb_audit_logs").select("user_id, action, entity_type, created_at, details").in("user_id", ids).order("created_at", { ascending: false }).limit(40)
    : { data: [] };
  const last = new Map<string, string>();
  (activity ?? []).forEach((a) => { if (a.user_id && !last.has(a.user_id)) last.set(a.user_id, a.created_at); });
  const name = new Map((staff ?? []).map((s) => [s.id, s.full_name || s.email]));

  return (
    <>
      <PanelHeader title="Staff" />
      <div className="grid gap-10 2xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          <section>
            <h2 className="text-[1.5rem]">Team</h2>
            {(staff ?? []).length === 0 ? (
              <EmptyState className="mt-3" title="No staff yet">Add your first staff member below. They get their own sign-in and see only the staff screens.</EmptyState>
            ) : (
              <ul className="panel mt-3 divide-y divide-beige px-5">
                {(staff as Profile[]).map((p) => <StaffRow key={p.id} p={p} lastActive={last.get(p.id) ?? null} />)}
              </ul>
            )}
          </section>
          <CreateStaffForm />
        </div>
        <section>
          <h2 className="text-[1.5rem]">Recent staff activity</h2>
          {(activity ?? []).length === 0 ? (
            <EmptyState className="mt-3" title="No staff activity yet">Accepted orders, payments and sold-out changes by staff appear here.</EmptyState>
          ) : (
            <ul className="mt-3 divide-y divide-beige border-y hairline text-[0.9375rem]">
              {(activity ?? []).map((a, i) => (
                <li key={i} className="py-2.5">
                  <p><strong>{name.get(a.user_id!)}</strong> · {a.action.replace(":", " ")}{(a.details as { order_number?: string } | null)?.order_number ? ` · ${(a.details as { order_number: string }).order_number}` : ""}</p>
                  <p className="text-[0.8125rem] text-warmgray">{formatDateTime(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
