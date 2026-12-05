import type { OrderStatus } from "./types";

/**
 * One colour per order status on the staff screens, taken from the Stickybuns palette only:
 * light caramel, caramel, espresso and the site's green. `ink` is the text colour on that colour.
 */
export const STATUS_TONE: Record<
  OrderStatus,
  { strip: string; ink: string; label: string }
> = {
  pending: { strip: "#c9945e", ink: "#22140d", label: "Waiting" },
  confirmed: { strip: "#9a5b22", ink: "#fffdf9", label: "Confirmed" },
  preparing: { strip: "#3a2419", ink: "#fffdf9", label: "Preparing" },
  ready: { strip: "#3f6b45", ink: "#fffdf9", label: "Ready" },
  completed: { strip: "#6f655c", ink: "#fffdf9", label: "Completed" },
  cancelled: { strip: "#9b2f24", ink: "#fffdf9", label: "Cancelled" },
};
