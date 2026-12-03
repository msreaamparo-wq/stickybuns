"use client";
import { useSyncExternalStore } from "react";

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
};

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
  add(line: Omit<CartLine, "key" | "quantity" | "instructions"> & { quantity?: number }) {
    load();
    const key = lineKey(line.productId, line.variantId);
    const existing = lines.find((l) => l.key === key);
    const qty = line.quantity ?? 1;
    if (existing) {
      commit(lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, l.quantity + qty) } : l)));
    } else {
      commit([...lines, { ...line, key, quantity: Math.min(50, qty), instructions: "" }]);
    }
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
