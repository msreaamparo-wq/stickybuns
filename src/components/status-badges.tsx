import type { OrderStatus, PaymentStatus } from "@/lib/types";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";

const ORDER_TONE: Record<OrderStatus, string> = {
  pending: "bg-[#f8efdc] text-warning",
  confirmed: "bg-[#ece4f3] text-[#5b3f7a]",
  preparing: "bg-[#e5edf5] text-[#2f557a]",
  ready: "bg-[#e6efe3] text-success",
  completed: "bg-cream text-espresso",
  cancelled: "bg-[#f8e8e5] text-danger",
};

const PAY_TONE: Record<PaymentStatus, string> = {
  unpaid: "bg-[#f8efdc] text-warning",
  paid: "bg-[#e6efe3] text-success",
  refunded: "bg-[#f8e8e5] text-danger",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${ORDER_TONE[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`badge ${PAY_TONE[status]}`}>{PAYMENT_STATUS_LABEL[status]}</span>;
}
