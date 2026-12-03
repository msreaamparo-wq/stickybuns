"use client";
import { useSyncExternalStore } from "react";
import type { OrderType } from "./types";

/** One line in the cart. Prices here are for display only; the database recalculates every total. */
export type CartLine = {
  key: string;
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  instructions: string;
  imageUrl: string | null;
  /** Category drawing to show when the item has no photo. */
  art?: string;
};

export type CartAddEvent = { name: string; variantName: string | null; quantity: number };
const addListeners = new Set<(e: CartAddEvent) => void>();
/** Subscribe to "added to cart" events (used for the confirmation toast). */
export function onCartAdd(listener: (e: CartAddEvent) => void) {
  addListeners.add(listener);
  return () => {
    addListeners.delete(listener);
  };
}

const STORAGE_KEY = "sb-cart-v1";
const EMPTY: CartLine[] = [];
let lines: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    lines = Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.productId === "string") : [];
  } catch {
    lines = [];
  }
}

function commit(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      loaded = false;
      load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return lines;
}

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export const lineKey = (productId: string, variantId: string | null) => `${productId}:${variantId ?? "base"}`;

export const cart = {
  add(line: Omit<CartLine, "key" | "quantity" | "instructions"> & { quantity?: number; instructions?: string }) {
    load();
    const { instructions: note, quantity, ...rest } = line;
    const key = lineKey(rest.productId, rest.variantId);
    const existing = lines.find((l) => l.key === key);
    const qty = Math.max(1, Math.floor(quantity ?? 1));
    const cleanNote = (note ?? "").trim().slice(0, 200);
    if (existing) {
      commit(
        lines.map((l) =>
          l.key === key ? { ...l, quantity: Math.min(50, l.quantity + qty), instructions: cleanNote || l.instructions } : l,
        ),
      );
    } else {
      commit([...lines, { ...rest, key, quantity: Math.min(50, qty), instructions: cleanNote }]);
    }
    addListeners.forEach((l) => l({ name: rest.name, variantName: rest.variantName, quantity: qty }));
  },
  setQuantity(key: string, quantity: number) {
    load();
    if (quantity < 1) return cart.remove(key);
    commit(lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, Math.floor(quantity)) } : l)));
  },
  setInstructions(key: string, instructions: string) {
    load();
    commit(lines.map((l) => (l.key === key ? { ...l, instructions: instructions.slice(0, 200) } : l)));
  },
  remove(key: string) {
    load();
    commit(lines.filter((l) => l.key !== key));
  },
  clear() {
    commit([]);
  },
};

export function cartCount(items: CartLine[]) {
  return items.reduce((n, l) => n + l.quantity, 0);
}

export function cartSubtotal(items: CartLine[]) {
  return items.reduce((n, l) => n + l.unitPrice * l.quantity, 0);
}

/* ---------- How the customer wants to order (pickup, delivery or dine-in) ---------- */


const METHOD_KEY = "sb-order-method-v1";
const METHODS: OrderType[] = ["pickup", "delivery", "dine_in"];
let method: OrderType | null = null;
let methodLoaded = false;
const methodListeners = new Set<() => void>();

function loadMethod() {
  if (methodLoaded || typeof window === "undefined") return;
  methodLoaded = true;
  try {
    const raw = window.localStorage.getItem(METHOD_KEY) as OrderType | null;
    method = raw && METHODS.includes(raw) ? raw : null;
  } catch {
    method = null;
  }
}

export function setOrderMethod(next: OrderType | null) {
  method = next;
  try {
    if (next) window.localStorage.setItem(METHOD_KEY, next);
    else window.localStorage.removeItem(METHOD_KEY);
  } catch {
    // Storage unavailable: the choice still lasts for this visit.
  }
  methodListeners.forEach((l) => l());
}

function subscribeMethod(listener: () => void) {
  methodListeners.add(listener);
  return () => methodListeners.delete(listener);
}

/** The order method chosen in the "How would you like to order?" dialog, or at checkout. */
export function useOrderMethod() {
  return useSyncExternalStore(
    subscribeMethod,
    () => {
      loadMethod();
      return method;
    },
    () => null,
  );
}
