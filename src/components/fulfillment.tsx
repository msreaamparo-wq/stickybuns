import type { Order, OrderType } from "@/lib/types";
import { ORDER_TYPE_LABEL } from "@/lib/format";
import { formatPickupTime } from "@/lib/pickup-slots";
import { PastryBoxIcon, ScooterIcon, CupIcon } from "./icons";

const TONE: Record<OrderType, string> = {
  pickup: "border-beige bg-[#fffdf9] text-espresso",
  delivery: "border-[#2f557a]/30 bg-[#e5edf5] text-[#2f557a]",
  dine_in: "border-beige bg-cream text-espresso",
};

/** Pickup, delivery or dine-in, with an icon so staff can tell orders apart at a glance. */
export function OrderTypeTag({ type, table }: { type: OrderType; table?: string | null }) {
  const Icon = type === "delivery" ? ScooterIcon : type === "dine_in" ? CupIcon : PastryBoxIcon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-xs border px-2 py-0.5 text-[0.8125rem] font-semibold ${TONE[type]}`}>
      <Icon size={15} />
      {ORDER_TYPE_LABEL[type]}
      {type === "dine_in" && table ? ` · Table ${table}` : ""}
    </span>
  );
}

/** The pickup time or delivery address for an order, for staff and owner views. */
export function FulfillmentDetails({
  order,
  className = "",
}: {
  order: Pick<Order, "order_type" | "pickup_at" | "delivery_address" | "delivery_fee">;
  className?: string;
}) {
  if (order.order_type === "pickup") {
    return (
      <p className={className}>
        <span className="text-warmgray">Pickup: </span>
        <strong>{order.pickup_at ? formatPickupTime(order.pickup_at) : "As soon as possible"}</strong>
      </p>
    );
  }
  if (order.order_type === "delivery") {
    return (
      <p className={className}>
        <span className="text-warmgray">Deliver to: </span>
        <AddressWithPin text={order.delivery_address ?? ""} />
      </p>
    );
  }
  return null;
}

/** Shows the delivery address, with the customer's map pin (if any) as a tappable link. */
function AddressWithPin({ text }: { text: string }) {
  const m = text.match(/^([\s\S]*?)\s*·\s*Map pin:\s*(https:\/\/www\.google\.com\/maps\?q=[-\d.]+,[-\d.]+)\s*$/);
  if (!m) return <strong className="whitespace-pre-line">{text}</strong>;
  return (
    <>
      <strong className="whitespace-pre-line">{m[1]}</strong>{" "}
      <a href={m[2]} target="_blank" rel="noopener noreferrer" className="link whitespace-nowrap">
        Open map pin
      </a>
    </>
  );
}
