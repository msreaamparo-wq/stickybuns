import { requireRole } from "@/lib/auth";
import { AccountNav } from "@/components/account-nav";
import { signOut } from "@/app/actions/auth";

export default async function CustomerAccountLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["customer"]);
  return (
    <div className="container-cafe pt-12 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b hairline pb-6">
        <div>
          <p className="text-warmgray">Your account</p>
          <h1 className="text-[2.75rem] leading-tight">{profile.full_name || "Welcome"}</h1>
        </div>
        <form action={signOut}>
          <input type="hidden" name="to" value="/" />
          <button type="submit" className="btn btn-secondary btn-sm">
            Sign out
          </button>
        </form>
      </div>
      <AccountNav
        items={[
          { href: "/customer/dashboard", label: "Overview" },
          { href: "/customer/orders", label: "Orders" },
          { href: "/customer/profile", label: "Profile" },
        ]}
      />
      <div className="pt-10">{children}</div>
    </div>
  );
}
