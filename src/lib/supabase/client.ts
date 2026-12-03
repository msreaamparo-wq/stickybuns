"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

let browserClient: ReturnType<typeof createBrowserClient> | undefined;

/** Supabase client for Client Components (realtime subscriptions, storage uploads). */
export function createClient() {
  if (!browserClient) {
    const { url, key } = supabaseEnv();
    browserClient = createBrowserClient(url, key);
  }
  return browserClient;
}
