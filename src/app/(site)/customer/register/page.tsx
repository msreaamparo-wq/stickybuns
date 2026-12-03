import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default function CustomerRegister() {
  return (
    <AuthCard
      title="Create an account"
      subtitle="Optional. An account keeps your order history in one place."
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/customer/login" className="link">
            Sign in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
