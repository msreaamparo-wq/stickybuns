"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createStaff, setStaffPermissions, staffAdmin } from "@/app/actions/owner";
import { ConfirmButton } from "@/components/confirm-dialog";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/lib/types";

export function CreateStaffForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"invite" | "password">("invite");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="panel space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const form = e.currentTarget;
        start(async () => {
          const res = await createStaff({
            full_name: String(f.get("full_name")),
            email: String(f.get("email")),
            mode,
            password: String(f.get("password") ?? ""),
            can_record_payments: f.get("can_record_payments") === "on",
            can_edit_menu: f.get("can_edit_menu") === "on",
          });
          if (!res.ok) return setMsg({ ok: false, text: res.error });
          setMsg({ ok: true, text: res.data?.invited ? "Invitation sent. They choose a password from the email." : "Account created. Share the temporary password in person and ask them to change it." });
          form.reset();
          router.refresh();
        });
      }}
    >
      <h2 className="text-2xl">Add a staff member</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="st-name" className="field-label">Full name</label>
          <input id="st-name" name="full_name" className="input" required maxLength={120} />
        </div>
        <div>
          <label htmlFor="st-email" className="field-label">Email</label>
          <input id="st-email" name="email" type="email" className="input" required />
        </div>
      </div>
      <fieldset>
        <legend className="field-label">How they get access</legend>
        <label className="flex items-center gap-2"><input type="radio" checked={mode === "invite"} onChange={() => setMode("invite")} /> Email an invitation</label>
        <label className="mt-1 flex items-center gap-2"><input type="radio" checked={mode === "password"} onChange={() => setMode("password")} /> Set a temporary password</label>
      </fieldset>
      {mode === "password" && (
        <div className="max-w-sm">
          <label htmlFor="st-pw" className="field-label">Temporary password</label>
          <input id="st-pw" name="password" type="password" className="input" minLength={10} autoComplete="new-password" required />
          <p className="field-hint">At least 10 characters.</p>
        </div>
      )}
      <fieldset className="space-y-1">
        <legend className="field-label">Permissions</legend>
        <label className="flex items-center gap-2"><input type="checkbox" name="can_record_payments" defaultChecked /> Can record payments</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="can_edit_menu" /> Can mark menu items sold out</label>
      </fieldset>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-success" : "text-danger"}>{msg.text}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Creating…" : "Add staff member"}</button>
    </form>
  );
}

export function StaffRow({ p, lastActive }: { p: Profile; lastActive: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "That didn't work.");
      router.refresh();
    });
  return (
    <li className="grid gap-3 py-4 lg:grid-cols-[1.4fr_1.4fr_auto] lg:items-center">
      <div>
        <p className="font-semibold">{p.full_name || "Unnamed"}</p>
        <p className="text-[0.875rem] text-warmgray">{p.email}</p>
        <p className="text-[0.8125rem] text-warmgray">
          Added {formatDate(p.created_at)}
          {lastActive ? ` · last action ${formatDate(lastActive)}` : " · no actions yet"}
        </p>
      </div>
      <div className="flex flex-col gap-1 text-[0.9375rem]">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={p.can_record_payments} disabled={pending || !p.is_active}
            onChange={(e) => run(() => setStaffPermissions(p.id, { can_record_payments: e.target.checked }))} /> Record payments
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={p.can_edit_menu} disabled={pending || !p.is_active}
            onChange={(e) => run(() => setStaffPermissions(p.id, { can_edit_menu: e.target.checked }))} /> Mark items sold out
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`badge ${p.is_active ? "bg-[#e6efe3] text-success" : "bg-cream text-warmgray"}`}>{p.is_active ? "Active" : "Deactivated"}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={pending} onClick={() => run(() => staffAdmin("set_active", p.id, !p.is_active))}>
          {p.is_active ? "Deactivate" : "Activate"}
        </button>
        <ConfirmButton label="Revoke access" className="btn btn-quiet min-h-10 text-[0.875rem] text-danger max-lg:min-h-11" disabled={pending}
          title={`Remove ${p.full_name || p.email}'s staff access?`}
          body={<>They are signed out and can no longer open the staff screens. Their past actions stay in the activity log.</>}
          confirmLabel="Remove staff access"
          onConfirm={async () => { const res = await staffAdmin("revoke", p.id); if (!res.ok) return res.error ?? "That didn't work."; router.refresh(); }} />
      </div>
      {error && <p role="alert" className="text-[0.875rem] text-danger lg:col-span-3">{error}</p>}
    </li>
  );
}
