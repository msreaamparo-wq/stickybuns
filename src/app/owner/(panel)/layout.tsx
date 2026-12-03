import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["owner"]);
  return (
    <DashboardShell
      area="owner"
      userName={profile.full_name || profile.email || "Owner"}
      roleLabel="Owner"
      nav={[
        { href: "/owner/dashboard", label: "Overview" },
        { href: "/owner/orders", label: "Orders" },
        { href: "/staff/orders", label: "Live order board" },
        { href: "/owner/menu", label: "Menu" },
        { href: "/owner/categories", label: "Categories" },
        { href: "/owner/gallery", label: "Gallery" },
        { href: "/owner/transactions", label: "Transactions" },
        { href: "/owner/reports", label: "Sales reports" },
        { href: "/owner/staff", label: "Staff" },
        { href: "/owner/customers", label: "Customers and messages" },
        { href: "/owner/settings", label: "Business settings" },
        { href: "/owner/audit-logs", label: "Activity log" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
