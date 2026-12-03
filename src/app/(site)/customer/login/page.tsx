import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard, DeniedNotice } from "@/components/auth-shell";
import { SignInForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function CustomerLogin({ searchParams }: PageProps<"/customer/login">) {
  const { next, denied } = await searchParams;
  return (
    <AuthCard
      title="Sign in"
      subtitle="See your order history and track orders. You don't need an account to order."
      footer={
        <p>
          New here?{" "}
          <Link href="/customer/register" className="link">
            Create an account
          </Link>
        </p>
      }
    >
      <DeniedNotice show={denied === "1"} />
      <SignInForm area="customer" next={typeof next === "string" ? next : undefined} />
    </AuthCard>
  );
}
