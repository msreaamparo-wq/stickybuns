import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

/** Handles links from Supabase emails (confirm sign-up, invite, password recovery). */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"), "/");
  const supabase = await createClient();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  if (ok) {
    // Customers who confirmed their email get their profile now. Staff/owner profiles already exist.
    const { data: user } = await supabase.auth.getUser();
    if (user.user && next.startsWith("/customer")) {
      await supabase.rpc("sb_ensure_customer_profile", {
        p_full_name: (user.user.user_metadata?.full_name as string | undefined) ?? "",
        p_phone: (user.user.user_metadata?.phone as string | undefined) ?? null,
      });
    }
    const dest = type === "invite" || type === "recovery" ? "/auth/update-password" : next;
    return NextResponse.redirect(new URL(dest, url.origin));
  }
  return NextResponse.redirect(new URL("/customer/login?link=expired", url.origin));
}
