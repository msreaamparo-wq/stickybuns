"use client";
import Link from "next/link";
import { useActionState } from "react";
import { updateCustomerProfile, type ProfileState } from "@/app/actions/orders";

const initial: ProfileState = {};

export function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState(updateCustomerProfile, initial);
  return (
    <form action={action} className="space-y-5">
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      {state.message && <p role="status" className="text-success">{state.message}</p>}
      <div>
        <label htmlFor="full_name" className="field-label">Full name</label>
        <input id="full_name" name="full_name" defaultValue={name} required maxLength={120} className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="phone" className="field-label">Mobile number</label>
        <input id="phone" name="phone" type="tel" defaultValue={phone} maxLength={30} className="input" autoComplete="tel" />
      </div>
      <div>
        <p className="field-label">Email</p>
        <p className="text-[0.9375rem] text-warmgray">{email}</p>
        <Link href="/customer/reset-password" className="btn btn-quiet mt-1 text-[0.9375rem]">Change password</Link>
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save details"}</button>
    </form>
  );
}
