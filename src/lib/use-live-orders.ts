"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "./supabase/client";
import type { Order, OrderStatus } from "./types";

export type LiveOrder = Order & { items: NonNullable<Order["items"]> };

/**
 * Orders for staff screens, kept current with Supabase Realtime. RLS limits rows to staff and owners.
 * Falls back to polling every 30 seconds if the realtime connection drops.
 */
export function useLiveOrders({ statuses, sinceHours = 36 }: { statuses: OrderStatus[]; sinceHours?: number }) {
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const key = statuses.join(",");
  const knownIds = useRef<Set<string> | null>(null);
  const [newIds, setNewIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    const since = new Date(Date.now() - sinceHours * 3600_000).toISOString();
    const { data, error } = await supabase
      .from("sb_orders")
      .select("*, items:sb_order_items(*)")
      .in("status", key.split(","))
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) {
      setError("Orders couldn't load. Check the connection.");
    } else {
      const list = (data ?? []) as LiveOrder[];
      if (knownIds.current) {
        const fresh = list.filter((o) => !knownIds.current!.has(o.id)).map((o) => o.id);
        if (fresh.length) setNewIds((prev) => [...prev, ...fresh]);
      }
      knownIds.current = new Set(list.map((o) => o.id));
      setOrders(list);
      setError(null);
    }
    setLoading(false);
  }, [key, sinceHours]);

  useEffect(() => {
    const supabase = createClient();
    // Initial fetch for an external system (Supabase); state is set after the network call resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const channel = supabase
      .channel(`sb-orders-${key}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sb_orders" }, () => void load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sb_payments" }, () => void load())
      .subscribe((status: string) => setConnected(status === "SUBSCRIBED"));
    const poll = setInterval(() => void load(), 30000);
    return () => {
      clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [key, load]);

  const acknowledge = useCallback((id: string) => setNewIds((prev) => prev.filter((x) => x !== id)), []);

  return { orders, loading, error, connected, reload: load, newIds, acknowledge };
}

/** A short two-note chime for new orders, made with Web Audio (no sound files). */
export function playChime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [660, 880].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Audio blocked until the page is interacted with; the visual highlight still shows.
  }
}
