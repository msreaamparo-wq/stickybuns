# Audit remediation checklist

Branch `audit-remediation`. Status values:

- **FIXED**: done in code on the branch and tested. The database migration is applied (5 December
  2026); the code goes live when the branch is merged to production (see `docs/MANUAL_STEPS.md`).
- **PARTIALLY FIXED**: the part that can be done without the café's information or account access is
  done; the rest is named.
- **BLOCKED BY OWNER INPUT**: needs facts only the café can give (`docs/OWNER_INPUT_CHECKLIST.md`).
- **BLOCKED BY EXTERNAL ACCESS**: needs the Supabase or Vercel dashboard, a paid plan, or a deployment.

## Menu and prices

| Audit finding | Status | What changed |
|---|---|---|
| No way to manage 45 prices at once | FIXED | `/owner/menu/review`: one table for every item, inline edits (name, category, group, description, options, prices), filters, multi-select, Approve with a confirmation listing each price, atomic save, clear errors |
| Prices could be approved at ₱0 or with placeholder options | FIXED | The database refuses approval unless every price is above ₱0 and no option is named "Option N" (deferred trigger + `sb_save_menu_items`). The editor checks the same rule as you type. |
| 0 of 45 prices approved | BLOCKED BY OWNER INPUT | Nothing is approved automatically. The owner confirms each price. |
| 33 options named "Option 1/2/3" (16 items) | PARTIALLY FIXED | Rename them inline; approval is blocked until renamed. The real names must come from the café. |
| "Cakes", "Pastries", "Sandwiches", "Cake Slices" look like categories | PARTIALLY FIXED | Flagged in the editor with three choices: rename, hide, or approve as one item. Nothing deleted. The decision is the owner's. |
| No sticky bun item | PARTIALLY FIXED | "Start a sticky bun draft" opens a pre-filled, hidden draft. Nothing is created until the owner saves. |
| No descriptions | PARTIALLY FIXED | Editable, flagged "Description: owner input needed". No text invented. |
| Owner edits weren't atomic | FIXED | The item form and the bulk editor both save through one database function: all or nothing. |
| Approvals not auditable | FIXED | Every change is in the activity log with the account and time (existing audit trigger), linked from the editor. |

## Public pages

| Audit finding | Status | What changed |
|---|---|---|
| Hero | FIXED | Tagline instead of repeated intro; "Order now" only when something can be ordered, otherwise "See the menu" and "Call to order"; open status worked out in the browser |
| "Why people stop by" generic | FIXED | Replaced by Coffee and Bakery, built from the real categories, counts and item names |
| "From the counter" showed unorderable items | FIXED | Only approved, priced, available items; the section hides when there are none |
| Dark CTA ran into the dark footer | FIXED | Light "visit" band with address, open status and directions |
| Repeated copy | FIXED | Each settings text is used once per page |
| Cakesicles showed cake pops | FIXED | Drawn category art until the café uploads a photo |
| Classic Latte photo poorly matched | FIXED | Replaced with a latte photo |
| Generic "Pastries" image | FIXED | Drawn art; no category fallbacks that show a different item |
| Barista Specials hard to browse | PARTIALLY FIXED | The owner can group items (`menu_group`); headings appear once a category has two groups. No Hot/Iced groups were invented: the data doesn't say which drinks come hot or iced. |
| About had a details table and a stock photo | FIXED | Removed; shows the café's own text and only the owner's own photo |
| Gallery empty grid of stock photos | FIXED | Link hidden from the menu and footer until real photos exist; the page explains and links to Instagram |
| "Order now" with nothing orderable | FIXED | Header, hero, menu and visit band all use the same rule |
| 404 page title | FIXED | "Page not found" |
| Homepage 207 px wider than a phone | FIXED | Found by the new browser tests (pre-existing): product cards now contain their hidden labels |

## Dashboards

| Audit finding | Status | What changed |
|---|---|---|
| Owner overview: 10 equal cards | FIXED | Waiting orders first, then "Needs your input", then three figures for today |
| Orders table scrolls sideways on phones | FIXED | Cards on phones with the status first; compact filters; new order-type filter |
| Staff board states | FIXED | Loading placeholders, error with "Try again now", highlighted waiting section, order type at the top of each card, free "Text customer" link for ready orders |

## Security and accounts

| Audit finding | Status | What changed |
|---|---|---|
| Roles and route protection | FIXED | Checked by 58 SQL tests and 45 browser tests (signed-out, wrong role, owner-only saves) |
| Leaked password protection off | BLOCKED BY EXTERNAL ACCESS | Dashboard setting, Pro plan and above. Exact steps and the Free-plan alternative in `docs/MANUAL_STEPS.md` |
| Redirect URLs | BLOCKED BY EXTERNAL ACCESS | Exact values in `docs/MANUAL_STEPS.md` |
| No owner or staff accounts | BLOCKED BY OWNER INPUT | Secure process documented (`sb_bootstrap_owner`, staff invitations). No accounts invented. |
| RLS review | FIXED | Security advisor reviewed; `sb_` findings are by design (explained); other apps' functions untouched |

## Performance

| Audit finding | Status | What changed |
|---|---|---|
| Functions in iad1, database in Singapore | FIXED | `vercel.json` region `sin1`; takes effect on the next deployment |
| No caching | FIXED | Public pages are static and refreshed by tags when the owner or staff change something; private pages stay uncached; the auth proxy runs only on signed-in areas |
| Menu HTML 237 KB | FIXED | Trimmed payload and static logo: −37% on the same data (measured locally) |
| Inline logo (~24 KB per page) | FIXED | Served once as `/brand/*.svg` |
| Image settings | FIXED | AVIF/WebP, fewer widths, 7-day cache |
| Before/after on the live site | BLOCKED BY EXTERNAL ACCESS | Needs a deployment; commands in `docs/MANUAL_STEPS.md` |

## Tests and CI

| Audit finding | Status | What changed |
|---|---|---|
| No browser tests | FIXED | 45 Playwright tests (Python) in `tests/e2e` |
| Mock outside the repo | FIXED | `tests/e2e/mock-supabase.mjs` |
| DB tests not in CI | FIXED | `scripts/db-test.sh` on a throwaway PostgreSQL in a CI job |
| CI coverage | FIXED | Lint, types, unit, build and browser tests; DB tests in a second job. Runs once the branch is pushed. |

## Payments, delivery, notifications

| Item | Status | Notes |
|---|---|---|
| Cash ordering | FIXED | Unchanged; covered by the browser order test |
| GCash, delivery | BLOCKED BY OWNER INPUT | Still off; the database refuses them without real details |
| Notifications | FIXED | Channel interface; staff board active; SMS and Messenger off (`docs/NOTIFICATIONS.md`) |
