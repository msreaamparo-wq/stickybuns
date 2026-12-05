# Staff dashboard redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the staff screens readable at a glance and on-brand: status colours, column board, dark kitchen screen, icon sidebar, photo sign-in.

**Architecture:** Styling and layout only, in the existing client components. One shared `STATUS_TONE` map gives each order status its colour; cards, columns, tabs and tiles read from it. No data, permission or order-flow changes.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind v4, Playwright e2e (Python) against the mock Supabase.

**Spec:** `docs/superpowers/specs/2026-12-05-staff-dashboard-redesign-design.md` (mockups approved by the owner on 2026-12-05)

## Global Constraints
- Palette from DESIGN.md; status colours: waiting `#c98a1b`, confirmed `#7a5ba8`, preparing `#3f73b5`, ready `#3f8a52`.
- Every action that exists today stays reachable (accept, start, ready, complete, record payment, text customer, reject/cancel).
- Line icons drawn inline as SVG (no emoji, no new dependency).
- Works from 375px to 1440px with no sideways scroll.

## Review Focus
- A board with zero orders in a column: the column still shows with an empty note, not a gap.
- Phone tabs when the chosen tab empties (order moves on): stays on that tab with its empty note.
- Long names and many items in a narrow column: text wraps, buttons stay full width.
- Reject/cancel and record-payment forms inside a narrow column card still fit.
- Kitchen screen with no orders: dark "Nothing to prepare" message, readable contrast.

---

### Task 1: Status tones and the order card
**Files:** Create `src/lib/status-tone.ts`; Modify `src/components/staff/order-card.tsx`; Test `tests/e2e/test_staff.py`
**Produces:** `STATUS_TONE: Record<OrderStatus, { strip: string; label: string }>` (hex strip colour, short column label: Waiting, Confirmed, Preparing, Ready, Completed, Cancelled).
- [ ] Card: 5px left strip in the status colour; order number 18px semibold; the first next-step button full width (`flex-1`), secondary actions beside it; Reject/Cancel quiet on the right.
- [ ] Existing staff tests still pass (accept, text customer).

### Task 2: Live pill and board columns
**Files:** Modify `src/components/staff/live-indicator.tsx`, `src/components/staff/staff-board.tsx`; Test `tests/e2e/test_staff.py`
- [ ] `LiveIndicator`: pill, green dot "Live" when connected, amber "Reconnecting…" otherwise.
- [ ] `StaffOrders`: from `md` up, four columns (Waiting, Confirmed, Preparing, Ready), each a cream rounded column with a coloured count; empty column shows "None right now". Below `md`, pill tabs with counts select one column (default: first non-empty, else Waiting).
- [ ] Test `test_board_shows_status_columns`: headings Waiting, Confirmed, Preparing, Ready visible at 1280px. Update `test_accept_a_waiting_order` heading check to "Waiting".
- [ ] Test `test_board_tabs_on_phone`: at 390px, the "Preparing" tab shows SB-261205-4A7B8 and hides SB-261205-7F3A1.

### Task 3: Overview tiles
**Files:** Modify `src/components/staff/staff-board.tsx` (`StaffOverview`)
- [ ] Five tiles (Waiting, Confirmed, Preparing, Ready, Today) with a 4px top edge in the tone colour and a line icon; Waiting tile filled caramel-amber with white text when > 0. Heading "Waiting to be accepted" and cards as before.

### Task 4: Kitchen counter screen
**Files:** Modify `src/components/staff/kitchen-board.tsx`, `src/app/staff/(panel)/kitchen/page.tsx`
- [ ] Full-bleed dark (`#1a0f09`) area inside the panel, title "Kitchen" in ivory, columns To make (confirmed) / Preparing / Ready, cards `#2a1a11` with a 6px tone strip, 24px item lines, one full-width coloured button; minutes turn red at 15+.
- [ ] Test `test_kitchen_is_dark_with_columns`: background of the kitchen area is dark and the "Mark ready" button exists for the preparing order.

### Task 5: Sidebar icons and photo sign-in
**Files:** Modify `src/components/dashboard-shell.tsx`, `src/components/auth-shell.tsx`
- [ ] Nav links get an icon chosen by href (overview/dashboard: home; orders: board; kitchen: bell; history: clock; menu: cup; categories: tag; gallery: image; transactions: receipt; reports: chart; staff: people; customers: chat; settings: gear; audit: list); active link as a pill.
- [ ] `AuthShell`: two columns from `lg` (photo `STOCK.coffeeAndBreads` with shade, wordmark and "Today's orders, one place." on it; form on the right), photo strip 160px tall on phones.
- [ ] Full e2e, unit, lint, typecheck, build; screenshots at 1280 and 390 checked against the mockups; DESIGN.md updated; commit.
