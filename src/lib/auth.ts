import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

export type Session = { userId: string; email: string | null; profile: Profile | null };

/** The signed-in user (verified from the JWT) and their Stickybuns profile, if any. */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  const { data: profile } = await supabase.from("sb_profiles").select("*").eq("id", claims.sub).maybeSingle();
  return { userId: claims.sub, email: (claims.email as string | undefined) ?? null, profile: (profile as Profile) ?? null };
});

const LOGIN: Record<Role, string> = { owner: "/owner/login", staff: "/staff/login", customer: "/customer/login" };

/**
 * Server-side gate for protected pages. The database enforces the same rules with RLS,
 * so this is not the only line of defence.
 */
export async function requireRole(allowed: Role[], loginRole: Role = allowed[0]): Promise<Session & { profile: Profile }> {
  const session = await getSession();
  if (!session) redirect(LOGIN[loginRole]);
  const p = session.profile;
  if (!p || !p.is_active || !allowed.includes(p.role)) redirect(`${LOGIN[loginRole]}?denied=1`);
  return session as Session & { profile: Profile };
}

export function homeFor(role: Role) {
  return role === "owner" ? "/owner/dashboard" : role === "staff" ? "/staff/dashboard" : "/customer/dashboard";
}

/** Only allow same-site relative redirects after sign-in. */
export function safeNext(next: unknown, fallback: string) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
