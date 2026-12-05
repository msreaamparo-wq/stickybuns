export type Role = "owner" | "staff" | "customer";
export type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded";
export type OrderType = "pickup" | "dine_in" | "delivery";
export type PaymentMethod = "cash" | "gcash";

export type OpeningHour = { day: string; open?: string; close?: string; closed?: boolean };

export type BusinessSettings = {
  id: number;
  business_name: string;
  address: string | null;
  phone: string | null;
  instagram_url: string | null;
  maps_url: string | null;
  opening_hours: OpeningHour[];
  accepting_orders: boolean;
  enabled_order_types: OrderType[];
  enabled_payment_methods: PaymentMethod[];
  gcash_account_name: string | null;
  gcash_number: string | null;
  service_fee: number;
  tagline: string | null;
  intro_text: string | null;
  about_text: string | null;
  philosophy_text: string | null;
  background_text: string | null;
  hero_image_url: string | null;
  delivery_confirmed: boolean;
  delivery_fee: number;
  delivery_area: string | null;
  /** The café's own map location; null until set. With it, the delivery fee goes by distance. */
  cafe_lat?: number | null;
  cafe_lng?: number | null;
  /** The base delivery fee covers up to this many km; each started km after adds delivery_per_km. */
  delivery_base_km?: number | string;
  delivery_per_km?: number | string;
  delivery_max_km?: number | string;
  scheduled_pickup: boolean;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
};

export type Variant = {
  id: string;
  product_id: string;
  variant_name: string;
  price: number;
  display_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  /** Optional group inside a category, set by the owner (null when not grouped). */
  menu_group?: string | null;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  base_price: number | null;
  is_available: boolean;
  is_published: boolean;
  is_featured: boolean;
  price_approved: boolean;
  price_status: "unverified" | "approved" | "needs_review";
  verification_note: string | null;
  display_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  variants?: Variant[];
  /** Listed on the menu, but the owner has not confirmed its price yet: not orderable. */
  price_pending?: boolean;
};

export type GalleryImage = {
  id: string;
  image_url: string;
  storage_path: string | null;
  caption: string | null;
  category: string | null;
  is_actual_photo: boolean;
  display_order: number;
  is_published: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  is_active: boolean;
  can_record_payments: boolean;
  can_edit_menu: boolean;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name_snapshot: string;
  variant_name_snapshot: string | null;
  unit_price_snapshot: number;
  quantity: number;
  subtotal: number;
  instructions: string | null;
};

export type Order = {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  order_type: OrderType;
  table_number: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  subtotal: number;
  fees: number;
  total: number;
  special_instructions: string | null;
  cancel_reason: string | null;
  pickup_at: string | null;
  delivery_address: string | null;
  delivery_fee: number;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
};

export type Payment = {
  id: string;
  order_id: string;
  payment_method: PaymentMethod;
  amount: number;
  amount_received: number | null;
  change_given: number | null;
  payment_status: "paid" | "refunded" | "pending_verification";
  transaction_reference: string | null;
  note: string | null;
  received_by: string | null;
  created_at: string;
};

export type TrackedOrder = {
  order_number: string;
  customer_name: string;
  order_type: OrderType;
  table_number: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod;
  subtotal: number;
  fees: number;
  total: number;
  special_instructions: string | null;
  cancel_reason: string | null;
  pickup_at: string | null;
  delivery_address: string | null;
  delivery_fee: number;
  created_at: string;
  updated_at: string;
  items: { name: string; variant: string | null; price: number; quantity: number; subtotal: number; instructions: string | null }[];
  history: { status: OrderStatus; at: string; reason: string | null }[];
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; details?: string[] };

/** A menu option as sent to visitors: only what the page needs. */
export type MenuVariant = { id: string; variant_name: string; price: number };

/**
 * A menu item as sent to visitors. Trimmed on the server so the page carries no internal
 * fields (timestamps, review notes, unapproved prices).
 */
export type MenuProduct = {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  base_price: number | null;
  is_available: boolean;
  is_featured: boolean;
  display_order: number;
  menu_group?: string | null;
  /** Listed by the owner before the price is confirmed: shown, never orderable. */
  price_pending?: boolean;
  variants: MenuVariant[];
};
