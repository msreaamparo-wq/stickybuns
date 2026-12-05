import type { OrderStatus } from "./types";

/** One colour per order status, shared by cards, columns, tabs and tiles on the staff screens. */
export const STATUS_TONE: Record<
  OrderStatus,
  { strip: string; label: string }
> = {
  pending: { strip: "#c98a1b", label: "Waiting" },
  confirmed: { strip: "#7a5ba8", label: "Confirmed" },
  preparing: { strip: "#3f73b5", label: "Preparing" },
  ready: { strip: "#3f8a52", label: "Ready" },
  completed: { strip: "#3a2419", label: "Completed" },
  cancelled: { strip: "#9b2f24", label: "Cancelled" },
};
