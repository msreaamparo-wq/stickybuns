import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth-shell";
import { ResetRequestForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ResetPassword() {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="We'll email you a link to choose a new password."
      footer={<Link href="/customer/login" className="link">Back to sign in</Link>}
    >
      <ResetRequestForm />
    </AuthCard>
  );
}
