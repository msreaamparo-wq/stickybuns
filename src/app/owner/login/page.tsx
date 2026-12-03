import type { Metadata } from "next";
import { AuthShell, DeniedNotice } from "@/components/auth-shell";
import { SignInForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Owner sign in", robots: { index: false } };

export default async function OwnerLogin({ searchParams }: PageProps<"/owner/login">) {
  const { next, denied } = await searchParams;
  return (
    <AuthShell title="Owner sign in" subtitle="Manage the menu, orders, staff and reports.">
      <DeniedNotice show={denied === "1"} />
      <SignInForm area="owner" next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  );
}
