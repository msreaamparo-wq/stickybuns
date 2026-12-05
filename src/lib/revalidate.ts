import "server-only";
import { updateTag } from "next/cache";
import { PUBLIC_TAGS } from "./data";

/**
 * Expires cached public content after a change. Call it from Server Actions only: the next
 * visitor waits for fresh data instead of seeing the old menu, prices or hours.
 */
export function refreshPublic(...areas: (keyof typeof PUBLIC_TAGS)[]) {
  for (const area of new Set(areas)) updateTag(PUBLIC_TAGS[area]);
}
