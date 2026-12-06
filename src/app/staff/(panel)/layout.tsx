import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole(["staff", "owner"], "staff");
  return (
    <DashboardShell
      area="staff"
      userName={profile.full_name || profile.email || "Staff"}
      roleLabel="Staff"
      nav={[
        { href: "/staff/dashboard", label: "Overview" },
        { href: "/staff/orders", label: "Incoming orders" },
        { href: "/staff/kitchen", label: "Kitchen view" },
        { href: "/staff/order-history", label: "Order history" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
