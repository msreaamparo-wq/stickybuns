import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/**
 * Anonymous Supabase client for public content (menu, settings, gallery). It never reads
 * cookies, so every visitor gets the same rows and the results can be cached safely.
 * Row Level Security still applies: it sees only what any visitor may see.
 */
export function createPublicClient() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
