# Order notifications

## What happens today (free)

- **Staff:** new orders and status changes reach the order board straight from the database
  (Supabase Realtime), with a sound and a count in the browser tab. If the live connection
  drops, the board checks again every 30 seconds.
- **Customers:** after ordering they get a tracking link that shows each status change.
- **"Text customer":** on a ready pickup or delivery order, staff can tap this button. It
  opens the staff phone's own messaging app with the message filled in. No SMS service, no
  cost to the café beyond that phone's plan.

## How it is built

`src/lib/notifications/index.ts` defines one small interface:

```ts
interface NotificationChannel {
  id: string;
  disabledReason(): string | null; // null = may send
  send(event: OrderEvent): Promise<void>;
}
```

`notify(event)` is called after an order is placed (`placeOrder`) and after each status
change (`updateOrderStatus`). It sends to every channel that may send, never throws, and never
makes the customer wait.

| Channel | State |
|---|---|
| `staff-board` | On. Delivery happens through Realtime, so it has nothing to send. |
| `sms` | **Off.** No provider is installed. |
| `messenger` | **Off.** No provider is installed. |

## Adding SMS or Messenger later

Only after the owner has chosen a provider and agreed to its cost:

1. Write an adapter that implements `NotificationChannel` and calls the provider's API.
2. Put its credentials in server-side environment variables on Vercel (never `NEXT_PUBLIC_`).
3. Replace the `notConfigured("sms", …)` entry in `CHANNELS` with the adapter, and make its
   `disabledReason()` return null only when `NOTIFY_SMS_ENABLED=true` and the credentials exist.
4. Customers must agree to messages before any are sent. Store that consent with the order.

`tests/notifications.test.ts` checks that SMS and Messenger stay off.
