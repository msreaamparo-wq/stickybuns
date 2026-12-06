// A small stand-in for the parts of Supabase the website calls (REST, RPC, Auth user, the
// tracking function). Used only by the end-to-end tests and local screenshots, so tests never
// touch the real café database. Not a full PostgREST: it understands the filters the app uses.
//
//   node tests/e2e/mock-supabase.mjs            # port 54321
//   MOCK_EMPTY=1     no menu at all
//   MOCK_NO_ORDERS=1 menu listed but nothing approved (nothing can be ordered)
//   MOCK_DELIVERY=1  delivery switched on with an area and a fee
//
// Test helpers: GET /__mock/state returns the recorded calls; POST /__mock/reset restores the data.
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 54321);
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const USERS = {
  owner: uuid(9001),
  staff: uuid(9002),
  customer: uuid(9003),
};

function seed() {
  const settings = {
    id: 1,
    business_name: "Stickybuns Cafe Guindulman",
    address: "84 San Antonio, Canhaway, Guindulman, Bohol 6310, Philippines",
    phone: "+63 920 487 1079",
    instagram_url: "https://www.instagram.com/stickybuns_cafe/",
    maps_url: null,
    opening_hours: [
      { day: "Monday", closed: true },
      ...[
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ].map((day) => ({ day, open: "08:00", close: "18:00" })),
    ],
    accepting_orders: true,
    enabled_order_types: ["pickup", "dine_in"],
    enabled_payment_methods: ["cash"],
    delivery_confirmed: false,
    delivery_fee: "0",
    delivery_area: null,
    scheduled_pickup: true,
    service_fee: "0",
    hero_image_url: null,
    gcash_name: null,
    gcash_number: null,
    gcash_qr_url: null,
    tagline: "Coffee, pastries and slow afternoons in Guindulman.",
    intro_text: "A neighbourhood coffee shop and bakery in Guindulman, Bohol.",
    about_text:
      "Stickybuns Cafe serves coffee, pastries, baked goods, desserts and refreshments in Guindulman, Bohol.",
    philosophy_text:
      "Good coffee, freshly baked treats, and a calm place to stay a while.",
    background_text:
      "Sticky Buns began as a cake shop and later grew into Stickybuns Cafe.",
  };
  if (process.env.MOCK_DELIVERY) {
    Object.assign(settings, {
      delivery_confirmed: true,
      enabled_order_types: ["pickup", "dine_in", "delivery"],
      delivery_fee: "40.00",
      delivery_area: "Guindulman town proper",
    });
  }
  const cat = {
    coffee: uuid(101),
    frappes: uuid(102),
    barista: uuid(103),
    pastries: uuid(104),
    cakes: uuid(105),
  };
  const categories = [
    [cat.coffee, "Coffee", "Espresso drinks, black or with milk."],
    [cat.frappes, "Frappes", "Blended iced coffee drinks."],
    [cat.barista, "Barista Specials", null],
    [cat.pastries, "Pastries", null],
    [cat.cakes, "Cakes", null],
  ].map(([id, name, description], i) => ({
    id,
    name,
    description,
    display_order: i + 1,
    is_active: true,
  }));

  let n = 200;
  let v = 500;
  const product = (
    category_id,
    name,
    {
      price = null,
      options = [],
      approved = true,
      published = true,
      ...extra
    } = {},
  ) => {
    const id = uuid(n++);
    return {
      id,
      category_id,
      name,
      description: extra.description ?? null,
      image_url: null,
      base_price: options.length ? null : price,
      is_available: extra.is_available ?? true,
      is_published: published,
      is_featured: extra.is_featured ?? false,
      price_approved: approved,
      price_status: approved ? "approved" : "unverified",
      verification_note: null,
      display_order: n,
      archived_at: null,
      menu_group: extra.menu_group ?? null,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
      variants: options.map(([variant_name, p], i) => ({
        id: uuid(v++),
        product_id: id,
        variant_name,
        price: p,
        display_order: i + 1,
        is_active: true,
      })),
    };
  };
  const noApproved = Boolean(process.env.MOCK_NO_ORDERS);
  const products = process.env.MOCK_EMPTY
    ? []
    : [
        product(cat.coffee, "Americano", {
          options: [
            ["Hot", 120],
            ["Iced", 140],
          ],
          is_featured: true,
          description: "Espresso and hot water.",
          approved: !noApproved,
        }),
        product(cat.coffee, "Spanish Latte", {
          options: [
            ["Hot", 130],
            ["Iced", 150],
          ],
          is_featured: true,
          approved: !noApproved,
        }),
        product(cat.barista, "Dirty Matcha", {
          options: [
            ["Hot", 150],
            ["Iced", 190],
          ],
          is_featured: true,
          approved: !noApproved,
        }),
        product(cat.pastries, "Croissants", {
          price: 95,
          is_featured: true,
          is_available: false,
          description: "Butter croissant.",
          approved: !noApproved,
        }),
        product(cat.barista, "Honey Americano", {
          price: 160,
          approved: !noApproved,
        }),
        product(cat.frappes, "Caramel Frappe", {
          price: 190,
          approved: !noApproved,
        }),
        product(cat.coffee, "Cappuccino", {
          price: 130,
          approved: !noApproved,
        }),
        product(cat.coffee, "Flat White", {
          options: [
            ["Option 1", 130],
            ["Option 2", 150],
          ],
          approved: false,
        }),
        product(cat.coffee, "Matcha Latte", {
          options: [
            ["Option 1", 140],
            ["Option 2", 160],
          ],
          approved: false,
        }),
        product(cat.frappes, "Mocha Frappe", { price: 180, approved: false }),
        product(cat.barista, "Sea Salt Cream", { price: 170, approved: false }),
        product(cat.pastries, "Banana Loaf", { price: 85, approved: false }),
        product(cat.pastries, "Pastries", { price: 90, approved: false }),
        product(cat.cakes, "Cakesicles", { price: 60, approved: false }),
        product(cat.cakes, "Cakes", { price: 950, approved: false }),
      ];

  const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
  const item = (
    oid,
    k,
    name,
    variant,
    price,
    quantity,
    instructions = null,
  ) => ({
    id: `${oid}-i${k}`,
    order_id: oid,
    product_id: null,
    variant_id: null,
    product_name_snapshot: name,
    variant_name_snapshot: variant,
    unit_price_snapshot: price,
    quantity,
    subtotal: price * quantity,
    instructions,
  });
  const order = (
    k,
    number,
    name,
    phone,
    type,
    table,
    status,
    pay,
    mins,
    items,
    extra = {},
  ) => {
    const id = uuid(7000 + k);
    const list = items.map((it, i) => item(id, i + 1, ...it));
    const subtotal = list.reduce((a, i) => a + i.subtotal, 0);
    return {
      id,
      order_number: number,
      customer_id: null,
      customer_name: name,
      customer_phone: phone,
      order_type: type,
      table_number: table,
      status,
      payment_status: pay,
      payment_method: "cash",
      subtotal,
      fees: extra.delivery_fee ?? 0,
      total: subtotal + (extra.delivery_fee ?? 0),
      special_instructions: extra.note ?? null,
      cancel_reason: status === "cancelled" ? "Item sold out" : null,
      created_at: ago(mins),
      updated_at: ago(mins),
      pickup_at: extra.pickup_at ?? null,
      delivery_address: extra.delivery_address ?? null,
      delivery_fee: extra.delivery_fee ?? 0,
      items: list,
    };
  };
  const orders = [
    order(
      1,
      "SB-261205-7F3A1",
      "Maria Santos",
      "09171234567",
      "pickup",
      null,
      "pending",
      "unpaid",
      2,
      [["Spanish Latte", "Iced", 150, 2, "Less sugar"]],
      { pickup_at: new Date(Date.now() + 3600e3).toISOString() },
    ),
    order(
      2,
      "SB-261205-2B9C4",
      "Jun Reyes",
      "09181112222",
      "dine_in",
      "4",
      "pending",
      "unpaid",
      5,
      [["Dirty Matcha", "Hot", 150, 1]],
      { note: "Celebrating a birthday" },
    ),
    order(
      3,
      "SB-261205-8D1E2",
      "Ana Cruz",
      "09223334444",
      "dine_in",
      "2",
      "confirmed",
      "unpaid",
      9,
      [["Americano", "Hot", 120, 1]],
    ),
    order(
      4,
      "SB-261205-4A7B8",
      "Leo Garcia",
      "09175556666",
      "pickup",
      null,
      "preparing",
      "paid",
      18,
      [["Caramel Frappe", null, 190, 3]],
    ),
    order(
      5,
      "SB-261205-9C2D3",
      "Bea Lim",
      "09170001111",
      "pickup",
      null,
      "ready",
      "paid",
      25,
      [["Cappuccino", null, 130, 1]],
    ),
    order(
      6,
      "SB-261205-1E5F6",
      "Carlo Tan",
      "09179998888",
      "dine_in",
      "6",
      "completed",
      "paid",
      70,
      [["Honey Americano", null, 160, 2]],
    ),
  ];
  const profiles = [
    {
      id: USERS.owner,
      full_name: "Owner Test",
      email: "owner@example.test",
      phone: null,
      role: "owner",
      is_active: true,
      can_record_payments: true,
      can_edit_menu: true,
      created_at: ago(9999),
    },
    {
      id: USERS.staff,
      full_name: "Staff Test",
      email: "staff@example.test",
      phone: null,
      role: "staff",
      is_active: true,
      can_record_payments: true,
      can_edit_menu: false,
      created_at: ago(9999),
    },
    {
      id: USERS.customer,
      full_name: "Customer Test",
      email: "customer@example.test",
      phone: null,
      role: "customer",
      is_active: true,
      can_record_payments: false,
      can_edit_menu: false,
      created_at: ago(9999),
    },
  ];
  const pay = (i, minutesAgo, amount, method, status, by, order) => ({
    id: `00000000-0000-4000-8000-0000000009${String(i).padStart(2, "0")}`,
    order_id: order.id,
    amount,
    payment_method: method,
    payment_status: status,
    transaction_reference: method === "gcash" ? "1023 456 789" : null,
    note: status === "refunded" ? "Wrong drink" : null,
    received_by: by,
    created_at: ago(minutesAgo),
    order: { id: order.id, order_number: order.order_number, customer_name: order.customer_name },
  });
  const paidOrders = orders.filter((o) => o.payment_status === "paid");
  const o0 = paidOrders[0] ?? orders[0];
  const o1 = paidOrders[1] ?? orders[1];
  const payments = [
    pay(1, 20, 570, "cash", "paid", USERS.staff, o0),
    pay(2, 45, 130, "gcash", "paid", USERS.staff, o1),
    pay(3, 60 * 24 + 30, 320, "cash", "paid", USERS.owner, o0),
    pay(4, 60 * 24 * 2 + 10, 450, "cash", "paid", USERS.staff, o1),
    pay(5, 60 * 24 * 2 + 50, 150, "gcash", "paid", USERS.staff, o0),
    pay(6, 60 * 24 * 4, 260, "cash", "paid", USERS.owner, o1),
    pay(7, 60 * 24 * 4 + 5, 130, "cash", "refunded", USERS.owner, o1),
    pay(8, 60 * 24 * 9, 380, "cash", "paid", USERS.staff, o0),
  ];
  return { settings, categories, products, orders, profiles, payments, calls: [] };
}

let db = seed();

const PLACEHOLDER = /^\s*option\s*\d+\s*$/i;
function approvalProblem(p) {
  const active = p.variants.filter((x) => x.is_active);
  if (!active.length)
    return p.base_price === null
      ? "it needs a price"
      : Number(p.base_price) <= 0
        ? "its price must be more than ₱0"
        : null;
  if (active.some((x) => PLACEHOLDER.test(x.variant_name)))
    return "its options still have placeholder names (Option 1, Option 2…)";
  if (active.some((x) => Number(x.price) <= 0))
    return "every option needs a price above ₱0";
  return null;
}

/** The caller from the Authorization header: one of USERS, or null for a visitor. */
function caller(req) {
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    return Object.values(USERS).includes(claims.sub) ? claims.sub : null;
  } catch {
    return null;
  }
}
const roleOf = (uid) => db.profiles.find((p) => p.id === uid)?.role ?? null;

/** Applies the PostgREST filters the app uses: eq, is.null, in.(…), neq. */
function filterRows(rows, params) {
  let out = rows;
  for (const [key, value] of params) {
    if (
      ["select", "order", "limit", "offset", "or", "on_conflict"].includes(key)
    )
      continue;
    const m = /^(eq|neq|is|in|gte|lt)\.(.*)$/.exec(value);
    if (!m) continue;
    const [, op, raw] = m;
    out = out.filter((r) => {
      const cell = r[key];
      if (op === "eq") return String(cell) === raw;
      if (op === "neq") return String(cell) !== raw;
      if (op === "is")
        return raw === "null"
          ? cell === null || cell === undefined
          : String(cell) === raw;
      if (op === "in")
        return raw
          .replace(/^\(|\)$/g, "")
          .split(",")
          .includes(String(cell));
      if (op === "gte") return String(cell) >= raw;
      if (op === "lt") return String(cell) < raw;
      return true;
    });
  }
  // Simple single-column ordering ("display_order" or "created_at.desc"), as PostgREST does.
  const order = params.get("order");
  if (order && !order.includes(",")) {
    const [col, dir] = order.split(".");
    if (out.some((r) => col in r)) {
      out = [...out].sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (dir === "desc" ? -1 : 1));
    }
  }
  const limit = params.get("limit");
  return limit ? out.slice(0, Number(limit)) : out;
}

function tableRows(name, uid) {
  const role = roleOf(uid);
  const staffish = role === "owner" || role === "staff";
  switch (name) {
    case "sb_business_settings":
      return [db.settings];
    case "sb_categories":
      return db.categories;
    case "sb_products":
      // Visitors only ever see approved, published items (as with RLS).
      return staffish
        ? db.products
        : db.products.filter(
            (p) => p.is_published && p.price_approved && !p.archived_at,
          );
    case "sb_profiles":
      return uid
        ? db.profiles.filter((p) => (role === "owner" ? true : p.id === uid))
        : [];
    case "sb_orders":
      return staffish ? db.orders : [];
    case "sb_order_items":
      return staffish ? db.orders.flatMap((o) => o.items) : [];
    case "sb_payments":
      return role === "owner" ? db.payments : [];
    case "sb_gallery_images":
    case "sb_audit_logs":
    case "sb_customer_inquiries":
      return [];
    default:
      return null;
  }
}

function body(req) {
  return new Promise((resolve) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => {
      try {
        resolve(b ? JSON.parse(b) : null);
      } catch {
        resolve(null);
      }
    });
  });
}

function send(res, status, data, headers = {}) {
  res.statusCode = status;
  for (const [k, val] of Object.entries(headers)) res.setHeader(k, val);
  res.end(data === undefined ? "" : JSON.stringify(data));
}

async function rpc(name, req, res, uid) {
  const args = (await body(req)) ?? {};
  db.calls.push({ rpc: name, args, uid });
  const role = roleOf(uid);
  if (name === "sb_menu_pending") {
    const pending = db.products.filter(
      (p) => p.is_published && !p.price_approved && !p.archived_at,
    );
    // Like the real function: no price columns for items whose price isn't approved.
    const keys = [
      "id",
      "category_id",
      "name",
      "description",
      "image_url",
      "is_available",
      "is_featured",
      "display_order",
      "menu_group",
    ];
    return send(
      res,
      200,
      pending.map((p) => Object.fromEntries(keys.map((k) => [k, p[k]]))),
    );
  }
  if (name === "sb_save_menu_items") {
    if (role !== "owner")
      return send(res, 403, {
        code: "42501",
        message: "Only the owner can change the menu.",
      });
    const items = args.p_items ?? [];
    const errors = [];
    const next = structuredClone(db.products);
    for (const it of items) {
      const p = next.find((x) => x.id === it.id);
      if (!p) {
        errors.push("An item no longer exists. Reload the page.");
        continue;
      }
      if (
        "base_price" in it &&
        it.base_price !== null &&
        !(Number(it.base_price) > 0)
      )
        errors.push(`${p.name}: the price must be more than ₱0`);
      for (const opt of it.variants ?? [])
        if (!(Number(opt.price) > 0))
          errors.push(
            `${p.name}: option "${opt.variant_name}" must cost more than ₱0`,
          );
      for (const k of [
        "name",
        "description",
        "category_id",
        "base_price",
        "is_published",
        "price_approved",
        "menu_group",
        "is_available",
        "is_featured",
      ])
        if (k in it)
          p[k] =
            typeof it[k] === "string" && k !== "category_id"
              ? it[k].trim() || null
              : it[k];
      if (it.variants)
        p.variants = p.variants.map((x) => {
          const u = it.variants.find((o) => o.id === x.id);
          return u
            ? {
                ...x,
                variant_name: u.variant_name,
                price: Number(u.price),
                is_active: u.is_active,
              }
            : x;
        });
      if (p.price_approved) {
        const why = approvalProblem(p);
        if (why) errors.push(`${p.name} can't be approved yet: ${why}`);
      }
      p.price_status = p.price_approved ? "approved" : "needs_review";
    }
    if (errors.length)
      return send(res, 400, {
        code: "23514",
        message: `SB_MENU_ERRORS ${errors.join(" | ")}`,
      });
    db.products = next;
    return send(res, 200, { saved: items.length, ids: items.map((i) => i.id) });
  }
  if (name === "sb_update_order_status") {
    if (role !== "owner" && role !== "staff")
      return send(res, 403, { message: "permission denied" });
    const o = db.orders.find((x) => x.id === args.p_order_id);
    if (!o) return send(res, 400, { message: "Order not found" });
    o.status = args.p_new_status;
    if (args.p_reason) o.cancel_reason = args.p_reason;
    return send(res, 200, null);
  }
  if (name === "sb_record_payment") {
    if (role !== "owner") return send(res, 403, { message: "You are not allowed to record payments" });
    const o = db.orders.find((x) => x.id === args.p_order_id);
    const total = o ? Number(o.total) : 300;
    if (args.p_method === "cash" && (args.p_amount_received ?? 0) < total)
      return send(res, 400, { message: "Amount received is less than the total" });
    if (o) o.payment_status = "paid";
    return send(res, 200, { change_given: args.p_method === "cash" ? args.p_amount_received - total : null });
  }
  if (name === "sb_place_order") {
    if (
      args.p_order_type === "delivery" &&
      !(args.p_delivery_address ?? "").trim()
    )
      return send(res, 400, {
        message: "Please enter your full delivery address",
      });
    const fee = args.p_order_type === "delivery" ? 40 : 0;
    db.lastOrder = args;
    return send(res, 200, {
      order_id: uuid(7999),
      order_number: "SB-261205-ABC12",
      tracking_token: "a".repeat(36),
      subtotal: 300,
      fees: fee,
      delivery_fee: fee,
      total: 300 + fee,
    });
  }
  if (name === "sb_sales_report") {
    return send(res, 200, {
      paid_revenue: 1460,
      paid_orders: 4,
      unpaid_total: 570,
      unpaid_orders: 3,
      refunded_total: 0,
      refunded_orders: 0,
      cancelled_orders: 1,
      total_orders: 7,
      by_status: {
        pending: 2,
        confirmed: 1,
        preparing: 1,
        ready: 1,
        completed: 1,
        cancelled: 1,
      },
      series: (() => {
        const out = [];
        const vals = [980, 1120, 0, 1340, 1520, 1980, 1460];
        const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
        for (let i = 6; i >= 0; i--) {
          const d = f.format(new Date(Date.now() - i * 86400000));
          if (vals[6 - i]) out.push({ bucket: `${d}T00:00:00`, revenue: vals[6 - i], orders: Math.round(vals[6 - i] / 200) });
        }
        return out;
      })(),
      best_sellers: [
        { name: "Spanish Latte", quantity: 6, revenue: 900 },
        { name: "Americano", quantity: 4, revenue: 480 },
        { name: "Dirty Matcha", quantity: 3, revenue: 450 },
      ],
      by_category: [],
    });
  }
  if (name === "sb_sales_analytics") {
    return send(res, 200, {
      current: { paid_revenue: 1460, paid_orders: 4, total_orders: 7, cancelled_orders: 1 },
      previous: { paid_revenue: 1300, paid_orders: 5, total_orders: 6, cancelled_orders: 0 },
      previous_series: (() => {
        const vals = [860, 1040, 0, 1210, 1600, 1720, 1300];
        const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
        return vals.map((v, j) => ({ bucket: `${f.format(new Date(Date.now() - (13 - j) * 86400000))}T00:00:00`, revenue: v })).filter((x) => x.revenue);
      })(),
      by_hour: { 9: 1, 10: 2, 14: 3, 15: 1 },
      by_weekday: { 6: 7 },
      by_type: { pickup: { orders: 3, revenue: 870 }, dine_in: { orders: 3, revenue: 590 }, delivery: { orders: 1, revenue: 0 } },
      by_payment: { cash: { orders: 6, revenue: 1310 }, gcash: { orders: 1, revenue: 150 } },
      customers: 6,
      returning_customers: 2,
    });
  }
  if (name === "sb_ensure_customer_profile") return send(res, 200, null);
  return send(res, 404, { message: `mock: no rpc ${name}` });
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    res.setHeader("content-type", "application/json");
    res.setHeader("access-control-allow-origin", req.headers.origin || "*");
    res.setHeader("access-control-allow-headers", "*");
    res.setHeader(
      "access-control-allow-methods",
      "GET,POST,PATCH,DELETE,OPTIONS,HEAD",
    );
    res.setHeader("access-control-expose-headers", "content-range");
    if (req.method === "OPTIONS") return send(res, 204);
    const uid = caller(req);

    if (url.pathname === "/__mock/state")
      return send(res, 200, {
        calls: db.calls,
        lastOrder: db.lastOrder ?? null,
        products: db.products,
        orders: db.orders,
      });
    if (url.pathname === "/__mock/reset") {
      db = seed();
      return send(res, 200, { ok: true });
    }
    // Password sign-in for the seeded people: any "<role>@example.test" with the password "right-password-1".
    if (url.pathname === "/auth/v1/token") {
      const b = (await body(req)) ?? {};
      const p = db.profiles.find(
        (x) => x.email === String(b.email ?? "").toLowerCase(),
      );
      if (!p || b.password !== "right-password-1")
        return send(res, 400, {
          error: "invalid_grant",
          error_description: "Invalid login credentials",
          code: "invalid_credentials",
        });
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
      const user = {
        id: p.id,
        aud: "authenticated",
        role: "authenticated",
        email: p.email,
        app_metadata: {},
        user_metadata: {},
      };
      const token = `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ sub: p.id, role: "authenticated", aud: "authenticated", email: p.email, exp })}.sig`;
      return send(res, 200, {
        access_token: token,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: exp,
        refresh_token: "test",
        user,
      });
    }
    if (url.pathname === "/auth/v1/logout") return send(res, 204);
    if (url.pathname.startsWith("/auth/v1/user")) {
      if (!uid) return send(res, 401, { message: "no session" });
      const p = db.profiles.find((x) => x.id === uid);
      return send(res, 200, {
        id: uid,
        aud: "authenticated",
        role: "authenticated",
        email: p.email,
        app_metadata: {},
        user_metadata: {},
      });
    }
    if (url.pathname.startsWith("/rest/v1/rpc/"))
      return rpc(url.pathname.split("/").pop(), req, res, uid);
    if (url.pathname.startsWith("/rest/v1/")) {
      const table = url.pathname.split("/").pop();
      const rows = tableRows(table, uid);
      if (rows === null)
        return send(res, 404, { message: `mock: no table ${table}` });
      const matched = filterRows(rows, url.searchParams);
      if (req.method === "PATCH") {
        const patch = (await body(req)) ?? {};
        db.calls.push({
          table,
          patch,
          uid,
          filter: Object.fromEntries(url.searchParams),
        });
        matched.forEach((r) => Object.assign(r, patch));
        return send(res, 204, undefined, {
          "content-range": `0-${Math.max(matched.length - 1, 0)}/${matched.length}`,
        });
      }
      if (req.method === "POST") {
        db.calls.push({ table, insert: await body(req), uid });
        return send(res, 201, []);
      }
      const single = (req.headers.accept ?? "").includes("vnd.pgrst.object");
      res.setHeader(
        "content-range",
        `0-${Math.max(matched.length - 1, 0)}/${matched.length}`,
      );
      if (req.method === "HEAD") return send(res, 200);
      return send(res, 200, single ? (matched[0] ?? null) : matched);
    }
    if (url.pathname === "/functions/v1/sb-track-order") {
      const o = db.lastOrder ?? {
        p_items: [],
        p_order_type: "pickup",
        p_customer_name: "Guest",
      };
      return send(res, 200, {
        order: {
          order_number: "SB-261205-ABC12",
          customer_name: o.p_customer_name,
          order_type: o.p_order_type,
          table_number: o.p_table_number ?? null,
          pickup_at: o.p_pickup_at ?? null,
          delivery_address: o.p_delivery_address ?? null,
          delivery_fee: 0,
          status: "pending",
          payment_status: "unpaid",
          payment_method: "cash",
          subtotal: 300,
          fees: 0,
          total: 300,
          special_instructions: o.p_instructions ?? null,
          cancel_reason: null,
          created_at: new Date().toISOString(),
          items: [
            {
              name: "Spanish Latte",
              variant: "Iced",
              price: 150,
              quantity: 2,
              subtotal: 300,
              instructions: null,
            },
          ],
          history: [
            { status: "pending", at: new Date().toISOString(), reason: null },
          ],
        },
      });
    }
    return send(res, 404, { message: `mock: not found ${url.pathname}` });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`mock supabase on ${PORT}`));
