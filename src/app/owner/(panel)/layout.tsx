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
        { label: "Today", items: [
          { href: "/owner/dashboard", label: "Overview" },
          { href: "/owner/orders", label: "Orders" },
          { href: "/owner/board", label: "Order board" },
        ] },
        { label: "Menu", items: [
          { href: "/owner/menu", label: "Menu" },
          { href: "/owner/categories", label: "Categories" },
          { href: "/owner/gallery", label: "Gallery" },
        ] },
        { label: "Money", items: [
          { href: "/owner/transactions", label: "Transactions" },
          { href: "/owner/reports", label: "Sales reports" },
        ] },
        { label: "Business", items: [
          { href: "/owner/staff", label: "Staff" },
          { href: "/owner/customers", label: "Customers" },
          { href: "/owner/settings", label: "Settings" },
          { href: "/owner/audit-logs", label: "Activity log" },
        ] },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
