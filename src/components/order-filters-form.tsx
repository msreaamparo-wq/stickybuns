import Link from "next/link";
import { activeFilterCount, hasFilters, type OrderFilters } from "@/lib/order-filters";

export function OrderFiltersForm({ action, filters, statuses = true }: { action: string; filters: OrderFilters; statuses?: boolean }) {
  const count = activeFilterCount(filters);
  return (
    <form action={action} className="mb-6" role="search" aria-label="Filter orders">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1 basis-60">
          <label htmlFor="f-q" className="field-label text-[0.875rem]">Search</label>
          <input id="f-q" name="q" type="search" defaultValue={filters.q} className="input min-h-11 py-2" placeholder="Order number, name or phone" />
        </div>
        <button type="submit" className="btn btn-primary">Search</button>
        {hasFilters(filters) && <Link href={action} className="btn btn-secondary">Reset</Link>}
      </div>
      <details className="group mt-3" open={count > 0}>
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-1 text-[0.9375rem] font-medium marker:hidden [&::-webkit-details-marker]:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 5h18M6 12h12M10 19h4" /></svg>
          Filters
          {count > 0 && <span className="rounded-full bg-caramel px-2 text-[0.75rem] text-ivory tabular" aria-label={`${count} active`}>{count}</span>}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="transition-transform duration-150 group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div className="panel mt-2 grid grid-cols-2 gap-3 p-4 sm:gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
      {statuses && (
        <div>
          <label htmlFor="f-status" className="field-label text-[0.875rem]">Status</label>
          <select id="f-status" name="status" defaultValue={filters.status ?? ""} className="input min-h-11 py-2">
            <option value="">Any status</option>
            {["pending", "confirmed", "preparing", "ready", "completed", "cancelled"].map((s) => (
              <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="f-payment" className="field-label text-[0.875rem]">Payment</label>
        <select id="f-payment" name="payment" defaultValue={filters.payment ?? ""} className="input min-h-11 py-2">
          <option value="">Any payment</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>
      <div>
        <label htmlFor="f-type" className="field-label text-[0.875rem]">Type</label>
        <select id="f-type" name="type" defaultValue={filters.type ?? ""} className="input min-h-11 py-2">
          <option value="">Any type</option>
          <option value="pickup">Pickup</option>
          <option value="dine_in">Dine-in</option>
          <option value="delivery">Delivery</option>
        </select>
      </div>
      <div>
        <label htmlFor="f-from" className="field-label text-[0.875rem]">From</label>
        <input id="f-from" name="from" type="date" defaultValue={filters.from} className="input min-h-11 py-2" />
      </div>
      <div>
        <label htmlFor="f-to" className="field-label text-[0.875rem]">To</label>
        <input id="f-to" name="to" type="date" defaultValue={filters.to} className="input min-h-11 py-2" />
      </div>
          <div className="col-span-2 lg:col-span-1">
            <button type="submit" className="btn btn-secondary w-full lg:w-auto">Apply filters</button>
          </div>
        </div>
      </details>
    </form>
  );
}

export function Pagination({ base, filters, total, pageSize }: { base: string; filters: OrderFilters; total: number; pageSize: number }) {
  const page = filters.page ?? 1;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries({ ...filters, page: p }).forEach(([k, v]) => v !== undefined && v !== "" && sp.set(k, String(v)));
    return `${base}?${sp.toString()}`;
  };
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-[0.9375rem]">
      <p className="text-warmgray tabular">{total} order{total === 1 ? "" : "s"} · page {page} of {pages}</p>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="btn btn-secondary btn-sm">Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="btn btn-secondary btn-sm">Next</Link>}
      </div>
    </nav>
  );
}
