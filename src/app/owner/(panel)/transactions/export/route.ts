import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/export";
import { manilaDayEnd, manilaDayStart } from "@/lib/order-filters";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (session?.profile?.role !== "owner" || !session.profile.is_active) return new NextResponse("Owner access required", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const valid = (s: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);
  const from = valid(sp.get("from")) ?? "2020-01-01";
  const to = valid(sp.get("to")) ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const supabase = await createClient();
  let q = supabase
    .from("sb_payments")
    .select("created_at, payment_method, payment_status, amount, amount_received, change_given, transaction_reference, note, order:sb_orders(order_number, customer_name)")
    .gte("created_at", manilaDayStart(from))
    .lt("created_at", manilaDayEnd(to))
    .order("created_at")
    .limit(10000);
  const method = sp.get("method");
  if (method === "cash" || method === "gcash") q = q.eq("payment_method", method);
  const { data, error } = await q;
  if (error) return new NextResponse(error.message, { status: 500 });
  const rows = [
    ["Date", "Order", "Customer", "Type", "Method", "Amount (PHP)", "Cash received", "Change", "Reference", "Note"],
    ...(data ?? []).map((p) => {
      const o = (Array.isArray(p.order) ? p.order[0] : p.order) as { order_number: string; customer_name: string } | null;
      return [
        new Date(p.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" }),
        o?.order_number ?? "",
        o?.customer_name ?? "",
        p.payment_status === "refunded" ? "Refund" : "Payment",
        p.payment_method,
        (p.payment_status === "refunded" ? -1 : 1) * Number(p.amount),
        p.amount_received ?? "",
        p.change_given ?? "",
        p.transaction_reference ?? "",
        p.note ?? "",
      ];
    }),
  ];
  return new NextResponse(toCsv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="stickybuns-transactions-${from}_to_${to}.csv"`, "Cache-Control": "no-store" },
  });
}
