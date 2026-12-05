# Owner analytics (Overview and Sales reports)

## Why
The owner wants to know, at a glance, **when the café is busy, what sells, and whether sales are going up or down**. That helps decide staff hours, what to bake or promote, and whether changes worked. Rea asked for it to be "neat", with charts that line up and use only the brand palette.

## Goals
- **Overview** (`/owner/dashboard`):
  - Today's paid sales, with ▲/▼ % against the same weekday last week.
  - Orders today and the average order value.
  - A 7-day sales chart comparing this week with last week.
  - Today's top 3 items.
- **Sales reports** (`/owner/reports`), keeping everything already there:
  - ▲/▼ % against the previous period of the same length.
  - Average order value.
  - Orders by hour (8 AM–6 PM, Manila time) and by weekday.
  - Order-type split (pickup, dine-in, delivery).
  - Payment-method split (cash, GCash).
  - Repeat customers, by phone number.
  - Cancel rate.

## Non-goals
- No new data collection, no tracking scripts and no third-party analytics.
- No chart library.

## Anti-goals
- Numbers that don't match the existing report or the CSV export.
- Rainbow or off-brand colours.
- Charts that only work with a mouse, or that can't be read by a screen reader.

## Constraints
- Figures come only from `sb_orders` and `sb_order_items`. Revenue counts paid orders only, like `sb_sales_report`.
- Owner-only: the new function checks `sb_is_owner()` and is granted to `authenticated`, revoked from `anon`.
- The production database is changed only with an additive migration (a new function). It is applied after Rea says yes.
- Brand palette only:
  - espresso `#3a2419`
  - caramel `#9a5b22`
  - latte `#c9945e`
  - cream `#f2e8d8`
  - green `#3f6b45` for "up"
  - red `#9b2f24` for "down"
- The 5 TEST orders count until they are deleted.

## Approaches
- **A. New `sb_sales_analytics(p_from, p_to)` database function (chosen).**
  - It returns hourly, weekday, type, payment, repeat-customer and cancel figures, plus the same metrics for the previous period.
  - It is fast, and it leaves `sb_sales_report` untouched.
- **B. Count in the Next.js server from raw orders.**
  - No DB change, but it gets slow as orders grow and duplicates the logic. Not chosen.

## Decided how
- Charts are hand-built SVG components in `src/components/owner/`:
  - existing `BarChart` style
  - a new line or compare chart
  - an hour heat strip
  - a split bar
- Each chart has an `aria-label` and a visually hidden data table.
- Layout uses a 12-column grid with matching panel heights and the same card style as `Stat`.
- Mockups go to Rea first. Code changes only after "go".

## Left to the builder
- Exact SVG sizing.
- Tick labels.
- The empty-state wording, in the existing tone.
