import Link from "next/link";
import type { OrderFilters } from "@/lib/order-filters";

export function OrderFiltersForm({ action, filters, statuses = true }: { action: string; filters: OrderFilters; statuses?: boolean }) {
  return (
    <form action={action} className="panel mb-6 grid grid-cols-2 gap-3 p-4 sm:gap-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
      <div className="col-span-2 lg:col-span-1">
        <label htmlFor="f-q" className="field-label text-[0.875rem]">Search</label>
        <input id="f-q" name="q" defaultValue={filters.q} className="input min-h-10 py-2" placeholder="Order number, name or phone" />
      </div>
      {statuses && (
        <div>
          <label htmlFor="f-status" className="field-label text-[0.875rem]">Status</label>
          <select id="f-status" name="status" defaultValue={filters.status ?? ""} className="input min-h-10 py-2">
            <option value="">Any status</option>
            {["pending", "confirmed", "preparing", "ready", "completed", "cancelled"].map((s) => (
              <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="f-payment" className="field-label text-[0.875rem]">Payment</label>
        <select id="f-payment" name="payment" defaultValue={filters.payment ?? ""} className="input min-h-10 py-2">
          <option value="">Any payment</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>
      <div>
        <label htmlFor="f-type" className="field-label text-[0.875rem]">Type</label>
        <select id="f-type" name="type" defaultValue={filters.type ?? ""} className="input min-h-10 py-2">
          <option value="">Any type</option>
          <option value="pickup">Pickup</option>
          <option value="dine_in">Dine-in</option>
          <option value="delivery">Delivery</option>
        </select>
      </div>
      <div>
        <label htmlFor="f-from" className="field-label text-[0.875rem]">From</label>
        <input id="f-from" name="from" type="date" defaultValue={filters.from} className="input min-h-10 py-2" />
      </div>
      <div>
        <label htmlFor="f-to" className="field-label text-[0.875rem]">To</label>
        <input id="f-to" name="to" type="date" defaultValue={filters.to} className="input min-h-10 py-2" />
      </div>
      <div className="col-span-2 flex gap-2 lg:col-span-1">
        <button type="submit" className="btn btn-primary btn-sm">Apply</button>
        <Link href={action} className="btn btn-secondary btn-sm">Clear</Link>
      </div>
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
