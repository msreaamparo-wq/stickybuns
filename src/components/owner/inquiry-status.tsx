"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setInquiryStatus } from "@/app/actions/owner";

export function InquiryStatus({ id, status }: { id: string; status: "new" | "read" | "resolved" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`inq-${id}`} className="sr-only">Message status</label>
      <select id={`inq-${id}`} className="input min-h-9 w-auto py-1.5 text-[0.875rem]" value={status} disabled={pending}
        onChange={(e) => start(async () => { await setInquiryStatus(id, e.target.value as "new" | "read" | "resolved"); router.refresh(); })}>
        <option value="new">New</option>
        <option value="read">Read</option>
        <option value="resolved">Resolved</option>
      </select>
    </div>
  );
}
