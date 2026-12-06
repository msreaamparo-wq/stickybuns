import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatDateTime, formatPeso, telHref } from "@/lib/format";
import { displayPhone, filterCustomers, summariseCustomers, type CustomerOrderRow, type CustomerSort } from "@/lib/customers";
import { PanelHeader } from "@/components/dashboard-shell";
import { InquiryStatus } from "@/components/owner/inquiry-status";

export const metadata: Metadata = { title: "Customers and messages", robots: { index: false } };

const PAGE_SIZE = 25;
const SORTS: Record<CustomerSort, string> = { recent: "Last visit", orders: "Most orders", spent: "Most spent" };

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function Customers({ searchParams }: PageProps<"/owner/customers">) {
  await requireRole(["owner"]);
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const sort = (Object.keys(SORTS).includes(one(sp.sort)) ? one(sp.sort) : "recent") as CustomerSort;
  const page = Math.max(1, Number.parseInt(one(sp.page), 10) || 1);

  const supabase = await createClient();
  const [{ data: orders }, { data: accounts }, { data: inquiries }] = await Promise.all([
    supabase.from("sb_orders")
      .select("customer_id, customer_name, customer_phone, total, payment_status, status, created_at")
      .order("created_at", { ascending: false }).limit(5000),
    supabase.from("sb_profiles").select("id, full_name, email, phone, created_at").eq("role", "customer").order("created_at", { ascending: false }).limit(300),
    supabase.from("sb_customer_inquiries").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  const everyone = summariseCustomers((orders ?? []) as CustomerOrderRow[]);
  const list = filterCustomers(everyone, q, sort);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const withOrders = new Set((orders ?? []).map((o) => o.customer_id).filter(Boolean));
  const accountsWithoutOrders = (accounts ?? []).filter((a) => !withOrders.has(a.id));
  const newMessages = (inquiries ?? []).filter((m) => m.status === "new").length;
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (sort !== "recent") u.set("sort", sort);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `/owner/customers${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PanelHeader title="Customers and messages">
        <a href="#messages" className="btn btn-secondary btn-sm">
          Messages{newMessages > 0 && <span className="ml-1.5 rounded-full bg-caramel px-1.5 text-[0.75rem] text-ivory tabular">{newMessages}</span>}
        </a>
      </PanelHeader>

      <section aria-labelledby="cust-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="cust-h" className="text-[1.5rem]">Customers</h2>
            <p className="mt-1 max-w-2xl text-[0.9375rem] text-warmgray">
              Everyone who has ordered, grouped by phone number. Guests and account holders are both here.
            </p>
          </div>
          <p className="tabular text-[0.9375rem] text-warmgray">{everyone.length} customer{everyone.length === 1 ? "" : "s"}</p>
        </div>

        <form action="/owner/customers" className="mt-4 flex flex-wrap items-end gap-3" role="search">
          <div className="min-w-0 flex-1 basis-56">
            <label htmlFor="c-q" className="field-label text-[0.875rem]">Find a customer</label>
            <input id="c-q" name="q" defaultValue={q} className="input min-h-11 py-2" placeholder="Name or phone number" />
          </div>
          <div>
            <label htmlFor="c-sort" className="field-label text-[0.875rem]">Sort by</label>
            <select id="c-sort" name="sort" defaultValue={sort} className="input min-h-11 py-2">
              {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>
          <button type="submit" className="btn btn-primary min-h-11">Search</button>
          {(q || sort !== "recent") && <Link href="/owner/customers" className="btn btn-quiet min-h-11">Clear</Link>}
        </form>

        {everyone.length === 0 ? (
          <div className="mt-4 rounded-sm border border-dashed border-beige p-10 text-center">
            <p className="font-medium">No customers yet</p>
            <p className="mt-1 text-[0.9375rem] text-warmgray">Customers appear here after their first order, online or at the counter.</p>
            <Link href="/owner/orders/new" className="btn btn-primary btn-sm mt-4">New order</Link>
          </div>
        ) : list.length === 0 ? (
          <div className="mt-4 rounded-sm border border-dashed border-beige p-10 text-center">
            <p className="font-medium">No customer matches “{q}”</p>
            <p className="mt-1 text-[0.9375rem] text-warmgray">Check the spelling, or search part of the phone number.</p>
            <Link href="/owner/customers" className="btn btn-secondary btn-sm mt-4">Show everyone</Link>
          </div>
        ) : (
          <>
            <ul className="panel mt-4 divide-y divide-beige" aria-label="Customers">
              {shown.map((c) => (
                <li key={c.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_10rem_5rem_7rem_8rem] md:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {c.name}
                      {c.hasAccount && <span className="badge ml-2 bg-cream align-middle text-espresso">Account</span>}
                    </p>
                    {c.otherNames.length > 0 && (
                      <p className="truncate text-[0.8125rem] text-warmgray">Also ordered as {c.otherNames.slice(0, 2).join(", ")}{c.otherNames.length > 2 ? "…" : ""}</p>
                    )}
                  </div>
                  <span className="tabular text-right text-[0.9375rem] md:text-left">
                    {c.phone ? <a className="link" href={telHref(c.phone)}>{displayPhone(c.phone)}</a> : <span className="text-warmgray">No number</span>}
                  </span>
                  <span className="tabular text-[0.875rem] text-warmgray md:text-right md:text-[0.9375rem] md:text-espresso">
                    {c.orders} order{c.orders === 1 ? "" : "s"}
                  </span>
                  <span className="tabular text-right text-[0.9375rem] font-medium">{formatPeso(c.spent)}</span>
                  <span className="col-span-2 flex items-center justify-between gap-3 text-[0.8125rem] text-warmgray md:col-span-1 md:block md:text-right">
                    <span>Last visit {formatDate(c.lastVisit)}</span>
                    {c.phone && <Link href={`/owner/orders?q=${encodeURIComponent(c.phone.slice(-10))}`} className="link md:block">See orders</Link>}
                  </span>
                </li>
              ))}
            </ul>
            <nav aria-label="Customer pages" className="mt-4 flex items-center justify-between text-[0.9375rem]">
              <p className="tabular text-warmgray">{list.length} shown · page {current} of {pages}</p>
              <div className="flex gap-2">
                {current > 1 && <Link href={href(current - 1)} className="btn btn-secondary btn-sm">Previous</Link>}
                {current < pages && <Link href={href(current + 1)} className="btn btn-secondary btn-sm">Next</Link>}
              </div>
            </nav>
            <p className="mt-2 text-[0.8125rem] text-warmgray">Spent counts paid orders only. Refunded, unpaid and cancelled orders are left out.</p>
          </>
        )}

        {accountsWithoutOrders.length > 0 && (
          <details className="mt-6">
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-[0.9375rem] font-medium">
              {accountsWithoutOrders.length} account{accountsWithoutOrders.length === 1 ? "" : "s"} with no orders yet
            </summary>
            <ul className="mt-2 divide-y divide-beige text-[0.9375rem]">
              {accountsWithoutOrders.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>{a.full_name || "—"} <span className="text-warmgray">· {a.email}</span></span>
                  <span className="text-warmgray">Joined {formatDate(a.created_at)}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section id="messages" className="mt-12 scroll-mt-6" aria-labelledby="msg-h">
        <h2 id="msg-h" className="text-[1.5rem]">Messages from the contact form</h2>
        {(inquiries ?? []).length === 0 ? (
          <div className="mt-3 rounded-sm border border-dashed border-beige p-8 text-center text-warmgray">
            No messages yet. Messages sent from the website&apos;s contact page appear here.
          </div>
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
    </>
  );
}
