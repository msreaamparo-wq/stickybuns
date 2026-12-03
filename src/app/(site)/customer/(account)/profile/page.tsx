import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

export default async function CustomerProfile() {
  const { profile } = await requireRole(["customer"]);
  return (
    <section className="max-w-lg">
      <h2 className="text-[2rem] leading-tight">Profile</h2>
      <p className="mt-2 text-warmgray">These details fill in checkout for you.</p>
      <div className="panel mt-6 p-6">
        <ProfileForm name={profile.full_name} phone={profile.phone ?? ""} email={profile.email ?? ""} />
      </div>
    </section>
  );
}
