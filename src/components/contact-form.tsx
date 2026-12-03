"use client";
import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/public";
import { CheckIcon } from "./icons";

const initial: InquiryState = { status: "idle" };

export function ContactForm() {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  const err = state.fieldErrors ?? {};

  if (state.status === "sent") {
    return (
      <div role="status" className="panel p-8">
        <p className="flex items-center gap-2 font-semibold text-success">
          <CheckIcon size={18} /> Message sent
        </p>
        <p className="mt-2 text-warmgray">Thank you. The café will reply by email or phone.</p>
      </div>
    );
  }

  const field = (name: string) => ({
    id: `c-${name}`,
    name,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `c-${name}-err` : undefined,
  });

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.status === "error" && state.message && (
        <p role="alert" className="text-[0.9375rem] text-danger">
          {state.message}
        </p>
      )}
      <div>
        <label htmlFor="c-name" className="field-label">
          Name
        </label>
        <input {...field("name")} className="input" autoComplete="name" required maxLength={120} />
        {err.name && <p id="c-name-err" className="mt-1 text-[0.8125rem] text-danger">{err.name}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-email" className="field-label">
            Email
          </label>
          <input {...field("email")} type="email" className="input" autoComplete="email" maxLength={200} />
          {err.email && <p id="c-email-err" className="mt-1 text-[0.8125rem] text-danger">{err.email}</p>}
        </div>
        <div>
          <label htmlFor="c-phone" className="field-label">
            Phone
          </label>
          <input {...field("phone")} type="tel" className="input" autoComplete="tel" maxLength={30} placeholder="0917 123 4567" />
        </div>
      </div>
      <p className="field-hint -mt-3">Give at least one so we can reply.</p>
      <div>
        <label htmlFor="c-subject" className="field-label">
          Subject <span className="font-normal text-warmgray">(optional)</span>
        </label>
        <input {...field("subject")} className="input" maxLength={150} placeholder="Cake order, opening hours" />
      </div>
      <div>
        <label htmlFor="c-message" className="field-label">
          Message
        </label>
        <textarea {...field("message")} className="input" rows={5} required maxLength={2000} />
        {err.message && <p id="c-message-err" className="mt-1 text-[0.8125rem] text-danger">{err.message}</p>}
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
