"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { setOrderMethod, useOrderMethod } from "@/lib/cart";
import { formatPeso, telHref } from "@/lib/format";
import { CheckIcon, CloseIcon, PastryBoxIcon, PhoneIcon, ScooterIcon } from "./icons";

export type OrderChoiceInfo = {
  pickup: boolean;
  dineIn: boolean;
  delivery: boolean;
  scheduledPickup: boolean;
  deliveryArea: string | null;
  deliveryFee: number;
  phone: string | null;
  acceptingOrders: boolean;
};

const Ctx = createContext<{ open: () => void } | null>(null);

/** Opens the "How would you like to order?" dialog. Falls back to a plain menu link without the provider. */
export function useOrderChoice() {
  return useContext(Ctx);
}

export function OrderChoiceProvider({ info, children }: { info: OrderChoiceInfo; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    setIsOpen(true);
  }, []);

  const close = useCallback(() => ref.current?.close(), []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onClose = () => {
      setIsOpen(false);
      opener.current?.focus?.();
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="order-choice-title"
        className="order-dialog"
        onClick={(e) => {
          // A click on the backdrop (the dialog element itself, outside the panel) closes it.
          if (e.target === e.currentTarget) close();
        }}
      >
        {isOpen && <OrderChoicePanel info={info} onClose={close} />}
      </dialog>
    </Ctx.Provider>
  );
}

function OrderChoicePanel({ info, onClose }: { info: OrderChoiceInfo; onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useOrderMethod();
  const [selected, setSelected] = useState<"pickup" | "delivery" | null>(
    current === "delivery" && info.delivery ? "delivery" : current === "pickup" || current === "dine_in" ? "pickup" : null,
  );

  function choose(m: "pickup" | "delivery") {
    setOrderMethod(m);
    onClose();
    if (pathname !== "/menu") router.push("/menu");
  }

  return (
    <div className="order-dialog-panel">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h2 id="order-choice-title" className="text-[clamp(1.75rem,4vw,2.25rem)] leading-tight">
            How would you like to order?
          </h2>
          <p className="mt-2 text-[0.9375rem] text-warmgray">You can change this later at checkout.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mt-1 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xs text-espresso transition-colors duration-200 hover:bg-cream"
          aria-label="Close"
        >
          <CloseIcon size={22} />
        </button>
      </div>

      {!info.acceptingOrders && (
        <p role="status" className="mt-5 rounded-xs border border-warning/30 bg-[#f8efdc] px-4 py-3 text-[0.9375rem] text-warning">
          Online ordering is paused right now. You can still browse the menu.
        </p>
      )}

      <div className="mt-7 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Order method">
        <OptionCard
          value="pickup"
          selected={selected === "pickup"}
          onSelect={() => setSelected("pickup")}
          available={info.pickup}
          icon={<PastryBoxIcon size={30} />}
          title="Pickup"
          description="Order ahead and collect it at the counter."
          facts={[
            info.scheduledPickup ? "As soon as possible, or choose a time" : "Ready as soon as possible",
            "No delivery fee",
            ...(info.dineIn ? ["Eating in? Choose dine-in at checkout"] : []),
          ]}
          action={
            <button type="button" className="btn btn-primary w-full" onClick={() => choose("pickup")} disabled={!info.pickup}>
              Order for pickup
            </button>
          }
        />
        <OptionCard
          value="delivery"
          selected={selected === "delivery"}
          onSelect={() => info.delivery && setSelected("delivery")}
          available={info.delivery}
          icon={<ScooterIcon size={30} />}
          title="Delivery"
          description={info.delivery ? "We bring your order to your address." : "Delivery isn't available online yet."}
          facts={
            info.delivery
              ? [
                  info.deliveryArea ? `Delivers to ${info.deliveryArea}` : "Delivery area set by the café",
                  info.deliveryFee > 0 ? `Delivery fee ${formatPeso(info.deliveryFee)}` : "No delivery fee",
                ]
              : ["Order for pickup instead, or call the café to ask about delivery"]
          }
          action={
            info.delivery ? (
              <button type="button" className="btn btn-primary w-full" onClick={() => choose("delivery")}>
                Order for delivery
              </button>
            ) : info.phone ? (
              <a href={telHref(info.phone)} className="btn btn-secondary w-full tabular">
                <PhoneIcon size={16} /> Call {info.phone}
              </a>
            ) : null
          }
        />
      </div>
    </div>
  );
}

function OptionCard({
  value,
  selected,
  onSelect,
  available,
  icon,
  title,
  description,
  facts,
  action,
}: {
  value: string;
  selected: boolean;
  onSelect: () => void;
  available: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
  facts: string[];
  action: React.ReactNode;
}) {
  return (
    <div
      className={`order-option ${selected ? "is-selected" : ""} ${available ? "" : "is-unavailable"}`}
      onClick={onSelect}
    >
      <div
        role="radio"
        aria-checked={selected}
        aria-disabled={!available}
        tabIndex={available ? 0 : -1}
        aria-label={title}
        data-value={value}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            onSelect();
          }
        }}
        className="flex items-start justify-between gap-4 rounded-xs outline-offset-4"
      >
        <span className="order-option-icon">{icon}</span>
        <span className={`order-option-check ${selected ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <CheckIcon size={14} />
        </span>
      </div>
      <h3 className="display mt-5 text-[1.75rem] leading-none">{title}</h3>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-warmgray">{description}</p>
      <ul className="mt-4 space-y-1.5 text-[0.875rem]">
        {facts.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-caramel" aria-hidden="true" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-6" onClick={(e) => e.stopPropagation()}>
        {action}
      </div>
    </div>
  );
}

/** The "Order now" button used across the site. Opens the dialog; works as a menu link without JavaScript. */
export function OrderNowButton({
  className = "btn btn-primary",
  children = "Order now",
  onBeforeOpen,
}: {
  className?: string;
  children?: React.ReactNode;
  onBeforeOpen?: () => void;
}) {
  const ctx = useOrderChoice();
  return (
    <a
      href="/menu"
      className={className}
      aria-haspopup="dialog"
      onClick={(e) => {
        if (!ctx) return;
        e.preventDefault();
        onBeforeOpen?.();
        ctx.open();
      }}
    >
      {children}
    </a>
  );
}
