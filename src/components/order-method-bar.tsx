"use client";
import { useOrderMethod } from "@/lib/cart";
import { useOrderChoice } from "./order-choice";
import { PastryBoxIcon, ScooterIcon } from "./icons";

const TEXT = { pickup: "Ordering for pickup", delivery: "Ordering for delivery", dine_in: "Ordering to eat in" } as const;

/** Shows the chosen order method with a way to change it. Hidden until the customer has chosen one. */
export function OrderMethodBar() {
  const method = useOrderMethod();
  const ctx = useOrderChoice();
  if (!method) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xs border hairline bg-[#fffdf9] px-4 py-3">
      <p className="flex items-center gap-2.5 text-[0.9375rem]">
        <span className="text-caramel">{method === "delivery" ? <ScooterIcon size={20} /> : <PastryBoxIcon size={20} />}</span>
        <span className="font-medium">{TEXT[method]}</span>
      </p>
      {ctx && (
        <button type="button" className="btn btn-quiet text-[0.9375rem]" onClick={() => ctx.open()}>
          Change
        </button>
      )}
    </div>
  );
}
