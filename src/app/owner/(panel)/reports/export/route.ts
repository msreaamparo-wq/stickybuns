import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { buildPdf, toCsv, type PdfLine } from "@/lib/export";
import { presetRange, salesReport, type Preset } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (session?.profile?.role !== "owner" || !session.profile.is_active) return new NextResponse("Owner access required", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") === "pdf" ? "pdf" : "csv";
  const preset = (["today", "week", "month", "year", "custom"].includes(sp.get("range") ?? "") ? sp.get("range") : "week") as Preset;
  const range = presetRange(preset, sp.get("from") ?? undefined, sp.get("to") ?? undefined);
  const { report: r, error } = await salesReport(range.from, range.to, range.bucket);
  if (!r) return new NextResponse(`Report failed: ${error}`, { status: 500 });

  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("sb_orders")
    .select("order_number, created_at, customer_name, order_type, status, payment_status, payment_method, total")
    .gte("created_at", range.from.toISOString())
    .lt("created_at", range.to.toISOString())
    .order("created_at")
    .limit(5000);

  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(d);
  const stamp = `${day(range.from)}_to_${day(new Date(range.to.getTime() - 1))}`;
  const when = (iso: string) => new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila" });
  const money = (n: number | string) => Number(n).toFixed(2);

  if (format === "csv") {
    const rows: (string | number)[][] = [
      ["Stickybuns Cafe sales report", range.label],
      [],
      ["Paid revenue (PHP)", money(r.paid_revenue)],
      ["Paid orders", r.paid_orders],
      ["Unpaid total (PHP)", money(r.unpaid_total)],
      ["Refunded total (PHP)", money(r.refunded_total)],
      ["Cancelled orders", r.cancelled_orders],
      ["All orders", r.total_orders],
      [],
      ["Period", "Paid revenue (PHP)", "Paid orders"],
      ...r.series.map((s) => [s.bucket.slice(0, 10), money(s.revenue), s.orders]),
      [],
      ["Best sellers", "Quantity", "Revenue (PHP)"],
      ...r.best_sellers.map((b) => [b.name, b.quantity, money(b.revenue)]),
      [],
      ["Category", "Quantity", "Revenue (PHP)"],
      ...r.by_category.map((b) => [b.category, b.quantity, money(b.revenue)]),
      [],
      ["Order", "Date", "Customer", "Type", "Status", "Payment status", "Method", "Total (PHP)"],
      ...(orders ?? []).map((o) => [o.order_number, when(o.created_at), o.customer_name, o.order_type, o.status, o.payment_status, o.payment_method, money(o.total)]),
    ];
    return new NextResponse(toCsv(rows), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="stickybuns-sales-${stamp}.csv"`, "Cache-Control": "no-store" },
    });
  }

  const lines: PdfLine[] = [
    { text: "Stickybuns Cafe - Sales report", size: 18, bold: true },
    { text: `${range.label} (${stamp.replace("_to_", " to ")})`, size: 10, gap: 2 },
    { text: `Generated ${when(new Date().toISOString())}`, size: 8 },
    { text: "Summary", size: 12, bold: true, gap: 10 },
    ...[
      ["Paid revenue", `PHP ${money(r.paid_revenue)}`],
      ["Paid orders", String(r.paid_orders)],
      ["Unpaid (open orders)", `PHP ${money(r.unpaid_total)} (${r.unpaid_orders})`],
      ["Refunds", `PHP ${money(r.refunded_total)} (${r.refunded_orders})`],
      ["Cancelled orders", String(r.cancelled_orders)],
      ["All orders", String(r.total_orders)],
    ].map(([a, b]) => ({ text: "", columns: [{ text: a, x: 48 }, { text: b, x: 547, align: "right" as const }] })),
    { text: "Paid revenue by period", size: 12, bold: true, gap: 10 },
    ...r.series.map((s) => ({ text: "", columns: [{ text: s.bucket.slice(0, 10), x: 48 }, { text: String(s.orders), x: 420, align: "right" as const }, { text: `PHP ${money(s.revenue)}`, x: 547, align: "right" as const }] })),
    { text: "Best-selling items", size: 12, bold: true, gap: 10 },
    ...r.best_sellers.map((b) => ({ text: "", columns: [{ text: b.name, x: 48 }, { text: String(b.quantity), x: 420, align: "right" as const }, { text: `PHP ${money(b.revenue)}`, x: 547, align: "right" as const }] })),
    { text: "Sales by category", size: 12, bold: true, gap: 10 },
    ...r.by_category.map((b) => ({ text: "", columns: [{ text: b.category, x: 48 }, { text: String(b.quantity), x: 420, align: "right" as const }, { text: `PHP ${money(b.revenue)}`, x: 547, align: "right" as const }] })),
    { text: "Orders", size: 12, bold: true, gap: 10 },
    { text: "", size: 8, bold: true, columns: [{ text: "Order", x: 48 }, { text: "Date", x: 150 }, { text: "Customer", x: 270 }, { text: "Status", x: 390 }, { text: "Total", x: 547, align: "right" }] },
    ...(orders ?? []).map((o) => ({
      text: "",
      size: 8,
      columns: [
        { text: o.order_number, x: 48 },
        { text: when(o.created_at), x: 150 },
        { text: String(o.customer_name).slice(0, 22), x: 270 },
        { text: `${o.status} / ${o.payment_status}`, x: 390 },
        { text: money(o.total), x: 547, align: "right" as const },
      ],
    })),
  ];
  return new NextResponse(Buffer.from(buildPdf(lines)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="stickybuns-sales-${stamp}.pdf"`, "Cache-Control": "no-store" },
  });
}
