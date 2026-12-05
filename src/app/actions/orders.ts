"use server";
import { z } from "zod";
import { notify } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

const itemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  quantity: z.number().int().min(1).max(50),
  instructions: z.string().max(200).default(""),
});

const orderSchema = z
  .object({
    items: z
      .array(itemSchema)
      .min(1, "Your cart is empty")
      .max(30, "Too many different items in one order"),
    name: z.string().trim().min(2, "Enter your name").max(120),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[^\d+]/g, ""))
      .pipe(z.string().regex(/^\+?\d{7,15}$/, "Enter a valid contact number")),
    orderType: z.enum(["pickup", "dine_in", "delivery"]),
    tableNumber: z.string().trim().max(10).optional().default(""),
    paymentMethod: z.enum(["cash", "gcash"]),
    instructions: z.string().trim().max(500).optional().default(""),
    deliveryAddress: z
      .string()
      .trim()
      .max(300, "Delivery address is too long")
      .optional()
      .default(""),
    // ISO timestamp of a chosen pickup slot; empty means as soon as possible.
    pickupAt: z
      .union([z.literal(""), z.iso.datetime()])
      .optional()
      .default(""),
    // The customer's map pin for delivery. The database works out the distance and the fee.
    deliveryLat: z
      .number()
      .min(-90)
      .max(90)
      .nullable()
      .optional()
      .default(null),
    deliveryLng: z
      .number()
      .min(-180)
      .max(180)
      .nullable()
      .optional()
      .default(null),
  })
  .refine((v) => v.orderType !== "delivery" || v.deliveryAddress.length >= 10, {
    message: "Enter your full delivery address, with a landmark",
    path: ["deliveryAddress"],
  });

export type PlaceOrderInput = z.input<typeof orderSchema>;
export type PlacedOrder = {
  orderNumber: string;
  trackingToken: string;
  total: number;
};

/**
 * Sends only product IDs, option IDs and quantities. The database looks up current approved
 * prices, checks availability and the café's settings, and calculates every total itself.
 */
export async function placeOrder(
  input: PlaceOrderInput,
): Promise<ActionResult<PlacedOrder>> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sb_place_order", {
    p_items: v.items.map((i) => ({
      product_id: i.productId,
      variant_id: i.variantId,
      quantity: i.quantity,
      instructions: i.instructions.trim() || null,
    })),
    p_customer_name: v.name,
    p_customer_phone: v.phone,
    p_order_type: v.orderType,
    p_table_number: v.orderType === "dine_in" ? v.tableNumber : null,
    p_payment_method: v.paymentMethod,
    p_instructions: v.instructions || null,
    p_delivery_address: v.orderType === "delivery" ? v.deliveryAddress : null,
    p_pickup_at: v.orderType === "pickup" && v.pickupAt ? v.pickupAt : null,
    ...(v.orderType === "delivery" &&
    v.deliveryLat !== null &&
    v.deliveryLng !== null
      ? { p_delivery_lat: v.deliveryLat, p_delivery_lng: v.deliveryLng }
      : {}),
  });
  if (error || !data)
    return { ok: false, error: friendlyError(error?.message) };
  void notify({
    type: "order_placed",
    orderNumber: data.order_number,
    orderType: v.orderType,
    total: Number(data.total),
  });
  return {
    ok: true,
    data: {
      orderNumber: data.order_number,
      trackingToken: data.tracking_token,
      total: Number(data.total),
    },
  };
}

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+\d\s()-]*$/, "Enter a valid phone number"),
});

export type ProfileState = { error?: string; message?: string };

export async function updateCustomerProfile(
  _prev: ProfileState,
  form: FormData,
): Promise<ProfileState> {
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims)
    return { error: "Sign in again to update your details." };
  const { error } = await supabase
    .from("sb_profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
    })
    .eq("id", claims.claims.sub);
  if (error) return { error: friendlyError(error.message) };
  return { message: "Details saved" };
}
