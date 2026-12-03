// Stickybuns Cafe: guest order tracking.
// The browser sends an order number and the one-time tracking token it received at checkout.
// The database function only returns the order when the SHA-256 hash of the token matches,
// so the orders table is never exposed to anonymous visitors.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: { order_number?: unknown; token?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  const orderNumber = String(body.order_number ?? "").trim().toUpperCase();
  const token = body.token ? String(body.token).trim() : null;
  if (!/^SB-\d{6}-[0-9A-F]{5}$/.test(orderNumber)) return json({ error: "Enter a valid order number" }, 400);
  if (token !== null && !/^[0-9a-f]{36}$/.test(token)) return json({ error: "Order not found" }, 404);

  // Use the anon key, and pass the caller's own JWT through (if any) so signed-in
  // customers can track their own orders without a token.
  const authHeader = req.headers.get("Authorization");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    auth: { persistSession: false },
    global: authHeader ? { headers: { Authorization: authHeader } } : undefined,
  });
  const { data, error } = await supabase.rpc("sb_track_order", { p_order_number: orderNumber, p_token: token });
  if (error) return json({ error: "Order not found" }, 404);
  return json({ order: data });
});
