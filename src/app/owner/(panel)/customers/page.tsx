import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, formatPeso, telHref } from "@/lib/format";
import { PanelHeader } from "@/components/dashboard-shell";
import { InquiryStatus } from "@/components/owner/inquiry-status";

export const metadata: Metadata = { title: "Customers and messages", robots: { index: false } };

export default async function Customers() {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const [{ data: customers }, { data: orders }, { data: inquiries }] = await Promise.all([
    supabase.from("sb_profiles").select("id, full_name, email, phone, created_at, is_active").eq("role", "customer").order("created_at", { ascending: false }).limit(300),
    supabase.from("sb_orders").select("customer_id, total, payment_status").not("customer_id", "is", null).limit(5000),
    supabase.from("sb_customer_inquiries").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  const stats = new Map<string, { count: number; spent: number }>();
  (orders ?? []).forEach((o) => {
    const s = stats.get(o.customer_id!) ?? { count: 0, spent: 0 };
    s.count += 1;
    if (o.payment_status === "paid") s.spent += Number(o.total);
    stats.set(o.customer_id!, s);
  });

  return (
    <>
      <PanelHeader title="Customers and messages" />
      <section id="messages">
        <h2 className="text-[1.5rem]">Messages from the contact form</h2>
        {(inquiries ?? []).length === 0 ? (
          <p className="mt-3 text-warmgray">No messages yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {(inquiries ?? []).map((m) => (
              <li key={m.id} className={`panel p-4 ${m.status === "new" ? "border-caramel-soft" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{m.subject || "Message"} <span className="font-normal text-warmgray">from {m.name}</span></p>
                    <p className="text-[0.8125rem] text-warmgray">
                      {formatDateTime(m.created_at)}
                      {m.email && <> · <a className="link" href={`mailto:${m.email}`}>{m.email}</a></>}
                      {m.phone && <> · <a className="link tabular" href={telHref(m.phone)}>{m.phone}</a></>}
                    </p>
                  </div>
                  <InquiryStatus id={m.id} status={m.status} />
                </div>
                <p className="mt-3 whitespace-pre-line text-[0.9375rem]">{m.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-[1.5rem]">Registered customers</h2>
        <p className="mt-1 text-[0.9375rem] text-warmgray">Guests who order without an account are listed with their orders, not here.</p>
        {(customers ?? []).length === 0 ? (
          <p className="mt-3 text-warmgray">No registered customers yet.</p>
        ) : (
          <div className="panel mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.9375rem]">
              <thead className="border-b hairline text-[0.8125rem] text-warmgray">
                <tr><th scope="col" className="px-4 py-2.5 font-medium">Name</th><th scope="col" className="px-4 py-2.5 font-medium">Contact</th><th scope="col" className="px-4 py-2.5 font-medium">Joined</th><th scope="col" className="px-4 py-2.5 text-right font-medium">Orders</th><th scope="col" className="px-4 py-2.5 text-right font-medium">Paid total</th></tr>
              </thead>
              <tbody className="divide-y divide-beige">
                {(customers ?? []).map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5">{c.full_name || "—"}</td>
                    <td className="px-4 py-2.5">{c.email}<span className="tabular block text-[0.8125rem] text-warmgray">{c.phone}</span></td>
                    <td className="px-4 py-2.5">{formatDate(c.created_at)}</td>
                    <td className="tabular px-4 py-2.5 text-right">{stats.get(c.id)?.count ?? 0}</td>
                    <td className="tabular px-4 py-2.5 text-right">{formatPeso(stats.get(c.id)?.spent ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
