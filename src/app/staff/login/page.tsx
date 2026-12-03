import type { Metadata } from "next";
import { AuthShell, DeniedNotice } from "@/components/auth-shell";
import { SignInForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function StaffLogin({ searchParams }: PageProps<"/staff/login">) {
  const { next, denied } = await searchParams;
  return (
    <AuthShell
      title="Staff sign in"
      subtitle="See and prepare today's orders."
      footer={<p>Staff accounts are created by the owner. There is no public sign-up.</p>}
    >
      <DeniedNotice show={denied === "1"} />
      <SignInForm area="staff" next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  );
}
