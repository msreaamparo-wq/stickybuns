import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

// Optimistic check only: real authorization happens on the server (requireRole) and in the database (RLS).
const loginFor: Record<string, string> = {
  owner: "/owner/login",
  staff: "/staff/login",
  customer: "/customer/login",
};

export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const [, area, page] = request.nextUrl.pathname.split("/");
  const isPublicAuthPage = page === "login" || page === "register" || page === "reset-password";
  if (area in loginFor && !isPublicAuthPage && !userId) {
    const url = request.nextUrl.clone();
    url.pathname = loginFor[area];
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)"],
};
