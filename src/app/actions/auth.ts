"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { homeFor, safeNext } from "@/lib/auth";
import type { Role } from "@/lib/types";

export type AuthState = { error?: string; message?: string };

/**
 * The address the visitor is on (Preview or live), so email links come back to the same site.
 * Falls back to NEXT_PUBLIC_SITE_URL, then localhost for development.
 */
async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host && /^[a-z0-9.-]+(:\d+)?$/i.test(host)) {
    const proto =
      h.get("x-forwarded-proto") ??
      (host.startsWith("localhost") ? "http" : "https");
    return `${proto === "http" ? "http" : "https"}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

const credentials = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

/** Sign in for one area. Signing in on the wrong door (e.g. a customer on the owner login) is refused. */
export async function signIn(
  area: Role,
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = credentials.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    return {
      error: /banned/i.test(error?.message ?? "")
        ? "This account has been deactivated. Ask the owner for access."
        : "Email or password is incorrect.",
    };
  }

  let { data: profile } = await supabase
    .from("sb_profiles")
    .select("role,is_active")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profile && area === "customer") {
    const { data: created } = await supabase.rpc("sb_ensure_customer_profile", {
      p_full_name:
        (data.user.user_metadata?.full_name as string | undefined) ?? "",
      p_phone: (data.user.user_metadata?.phone as string | undefined) ?? null,
    });
    profile = created ? { role: "customer", is_active: true } : null;
  }

  const allowed: Record<Role, Role[]> = {
    owner: ["owner"],
    staff: ["staff", "owner"],
    customer: ["customer"],
  };
  // Café accounts that used the other café door (staff on the owner sign-in, for example) are
  // sent to their own area instead of being refused; every area still checks the role itself.
  if (
    profile?.is_active &&
    (profile.role === "staff" || profile.role === "owner") &&
    !allowed[area].includes(profile.role)
  ) {
    redirect(homeFor(profile.role as Role));
  }
  if (
    !profile ||
    !profile.is_active ||
    !allowed[area].includes(profile.role as Role)
  ) {
    await supabase.auth.signOut();
    return {
      error:
        area === "customer"
          ? "This sign-in is for customers. Café staff, use the staff sign-in."
          : profile && !profile.is_active
            ? "This account has been switched off. Ask the owner for access."
            : "This sign-in is for café staff. Customers, use the customer sign-in.",
    };
  }
  redirect(
    safeNext(
      form.get("next"),
      area === "staff" ? "/staff/dashboard" : homeFor(area),
    ),
  );
}

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Enter your name").max(120),
    phone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[+\d\s()-]*$/, "Enter a valid phone number"),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72)
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/\d/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "The passwords don't match",
    path: ["confirm"],
  });

/** Optional customer registration. Everyone who registers here is a customer; roles are never chosen by the user. */
export async function registerCustomer(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      data: { full_name: v.full_name, phone: v.phone },
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=/customer/dashboard`,
    },
  });
  if (error)
    return {
      error: /registered/i.test(error.message)
        ? "An account with this email already exists. Sign in instead."
        : error.message,
    };
  if (data.session) {
    await supabase.rpc("sb_ensure_customer_profile", {
      p_full_name: v.full_name,
      p_phone: v.phone || null,
    });
    redirect("/customer/dashboard");
  }
  return { message: "Check your email to confirm your account, then sign in." };
}

export async function requestPasswordReset(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const email = z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email" };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${await siteUrl()}/auth/callback?next=/auth/update-password`,
  });
  // Same answer whether or not the account exists, so emails can't be probed.
  return {
    message: "If an account uses that email, a reset link is on its way.",
  };
}

export async function updatePassword(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) return { error: "Use at least 8 characters" };
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return { error: "Use letters and at least one number" };
  if (pw !== form.get("confirm")) return { error: "The passwords don't match" };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims)
    return { error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) return { error: error.message };
  const { data: profile } = await supabase
    .from("sb_profiles")
    .select("role")
    .eq("id", claims.claims.sub)
    .maybeSingle();
  redirect(profile ? homeFor(profile.role as Role) : "/customer/dashboard");
}

export async function signOut(form: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(safeNext(form.get("to"), "/"));
}
