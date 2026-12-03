"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

const inquirySchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(120),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(200)]),
    phone: z.string().trim().max(30),
    subject: z.string().trim().max(150),
    message: z.string().trim().min(5, "Write a short message").max(2000),
    website: z.string().max(0).optional(), // honeypot: bots fill it, people don't see it
  })
  .refine((v) => v.email !== "" || v.phone !== "", { message: "Give an email or a phone number so we can reply", path: ["email"] });

export type InquiryState = { status: "idle" | "sent" | "error"; message?: string; fieldErrors?: Record<string, string> };

export async function submitInquiry(_prev: InquiryState, form: FormData): Promise<InquiryState> {
  const parsed = inquirySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    parsed.error.issues.forEach((i) => {
      const k = String(i.path[0] ?? "form");
      fieldErrors[k] ??= i.message;
    });
    if (fieldErrors.website) return { status: "sent" }; // silently drop bot submissions
    return { status: "error", message: "Check the highlighted fields.", fieldErrors };
  }
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("sb_submit_inquiry", {
    p_name: v.name,
    p_email: v.email || null,
    p_phone: v.phone || null,
    p_subject: v.subject || null,
    p_message: v.message,
  });
  if (error) return { status: "error", message: friendlyError(error.message) };
  return { status: "sent" };
}

export async function trackOrder(orderNumber: string, token: string | null): Promise<ActionResult<unknown>> {
  const number = orderNumber.trim().toUpperCase();
  if (!/^SB-\d{6}-[0-9A-F]{5}$/.test(number)) return { ok: false, error: "Enter the order number from your confirmation, like SB-261203-A1B2C." };
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("sb-track-order", {
    body: { order_number: number, token: token?.trim() || null },
  });
  if (error || !data?.order) {
    return { ok: false, error: "We couldn't find that order. Check the number, or open the tracking link from your confirmation." };
  }
  return { ok: true, data: data.order };
}
