import "server-only";
import type { OrderStatus, OrderType } from "@/lib/types";

/**
 * Order notifications.
 *
 * Every channel implements one small interface. Today the only active one is the staff order
 * board, which already receives new orders and status changes straight from the database
 * (Supabase Realtime) and plays a sound, so its adapter has nothing to send. Customers follow
 * their order on the tracking page.
 *
 * SMS and Messenger are listed but OFF. They stay off until the owner chooses a provider,
 * agrees to its cost, and its credentials are added as server-side environment variables. No
 * paid service is called from this code. See docs/NOTIFICATIONS.md.
 */
export type OrderEvent =
  | { type: "order_placed"; orderNumber: string; orderType: OrderType; total: number }
  | { type: "order_status"; orderId: string; status: Exclude<OrderStatus, "pending"> };

export interface NotificationChannel {
  /** Short id for logs and settings, e.g. "sms". */
  readonly id: string;
  /** Why the channel is off, or null when it may send. */
  disabledReason(): string | null;
  send(event: OrderEvent): Promise<void>;
}

/** The staff board: delivery happens through Supabase Realtime, so there is nothing to send here. */
const staffBoard: NotificationChannel = {
  id: "staff-board",
  disabledReason: () => null,
  send: async () => {},
};

/** A channel that needs a provider the café hasn't set up. It never sends. */
function notConfigured(id: string, envFlag: string): NotificationChannel {
  return {
    id,
    disabledReason: () =>
      process.env[envFlag] === "true"
        ? `${id}: switched on, but no provider adapter is installed yet`
        : `${id}: off (set ${envFlag}=true only after a provider is chosen and paid for)`,
    send: async () => {
      throw new Error(`${id} is not set up`);
    },
  };
}

export const CHANNELS: NotificationChannel[] = [
  staffBoard,
  notConfigured("sms", "NOTIFY_SMS_ENABLED"),
  notConfigured("messenger", "NOTIFY_MESSENGER_ENABLED"),
];

/**
 * Sends an order event to every channel that may send. Never throws and never delays the
 * customer: failures are logged for the owner's developer, not shown to the customer.
 */
export async function notify(event: OrderEvent, channels: NotificationChannel[] = CHANNELS) {
  const active = channels.filter((c) => c.disabledReason() === null);
  const results = await Promise.allSettled(active.map((c) => c.send(event)));
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`[notify] ${active[i].id} failed for ${event.type}:`, r.reason);
  });
  return { sent: active.map((c) => c.id) };
}
