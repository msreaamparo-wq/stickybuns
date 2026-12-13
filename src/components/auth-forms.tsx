"use client";
import Link from "next/link";
import { useActionState } from "react";
import {
  registerCustomer,
  requestPasswordReset,
  signIn,
  updatePassword,
  type AuthState,
} from "@/app/actions/auth";
import type { Role } from "@/lib/types";

const initial: AuthState = {};

function Notice({ state }: { state: AuthState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-xs border border-danger/30 bg-[#f8e8e5] px-3 py-2 text-[0.9375rem] text-danger">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="rounded-xs border border-success/30 bg-[#e6efe3] px-3 py-2 text-[0.9375rem] text-success">
        {state.message}
      </p>
    );
  return null;
}

export function SignInForm({ area, next }: { area: Role; next?: string }) {
  const [state, action, pending] = useActionState(signIn.bind(null, area), initial);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <Link href={`/${area}/reset-password`} className="btn btn-quiet text-[0.8125rem]">
            Forgot password?
          </Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerCustomer, initial);
  if (state.message) return <Notice state={state} />;
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <div>
        <label htmlFor="full_name" className="field-label">
          Full name
        </label>
        <input id="full_name" name="full_name" autoComplete="name" required className="input" maxLength={120} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">
            Mobile number
          </label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" placeholder="0917 123 4567" />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
          <p className="field-hint">At least 8 characters, with letters and a number.</p>
        </div>
        <div>
          <label htmlFor="confirm" className="field-label">
            Confirm password
          </label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="input" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);
  return (
    <form action={action} className="space-y-5">
      <Notice state={state} />
      <div>
        <label htmlFor="password" className="field-label">
          New password
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        <p className="field-hint">At least 8 characters, with letters and a number.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="field-label">
          Confirm new password
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="input" />
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
