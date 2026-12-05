# Stickybuns Cafe

The website and café management system for **Stickybuns Cafe Guindulman**: a café and bakery at 84 San Antonio, Canhaway, Guindulman, Bohol.

The project has four parts:

- **Public website:** home, menu, gallery, about, contact and visit us (with a map and directions).
- **Online ordering:** guest checkout for pickup or dine-in, cash payment, and order tracking.
- **Staff dashboard:** live incoming orders, a kitchen/barista view and payment recording.
- **Owner dashboard:** menu, gallery, staff, transactions, sales reports with CSV/PDF export, business settings and an activity log.

**Live site:** https://stickybuns.vercel.app (hosted on Vercel; every push to `main` deploys automatically)

- Staff sign-in: https://stickybuns.vercel.app/staff/login
- Owner sign-in: https://stickybuns.vercel.app/owner/login

It is built with Next.js 16 (App Router), TypeScript and Tailwind CSS 4. Supabase provides PostgreSQL, Auth, Storage, Realtime and Edge Functions, with Row Level Security on every table.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:3000
```

`.env.local` needs these values:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable key (`sb_publishable_…`) |
| `NEXT_PUBLIC_SITE_URL` | The address the site runs at, for example `http://localhost:3000` or your live domain |

Both Supabase values are safe in the browser. **Never** put the service-role key in this app or in `.env.local`. Admin work (creating staff accounts) runs in the `sb-staff-admin` Edge Function, which reads the key from Supabase itself.

---

## Deploying on Vercel

Import the GitHub repository in Vercel (framework preset: Next.js) and set three environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` (the live address, e.g. `https://stickybuns.vercel.app`). After changing a variable, redeploy so it takes effect.

---

## Supabase setup

The database objects use an `sb_` prefix, so they can share a Supabase project with other apps.

### 1. Apply the migrations

The SQL lives in `supabase/migrations/`, in order. If you use the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

You can also paste each file, in order, into **SQL Editor → New query** and run it.

The migrations create:

- Tables:
  - `sb_profiles`, `sb_categories`, `sb_products`, `sb_product_variants`
  - `sb_orders`, `sb_order_items`, `sb_order_status_history`, `sb_payments`
  - `sb_business_settings`, `sb_gallery_images`, `sb_customer_inquiries`, `sb_audit_logs`
- RLS policies on every table.
- Functions that run every sensitive operation:
  - placing orders: `sb_place_order`
  - tracking orders: `sb_track_order`
  - status changes: `sb_update_order_status`
  - payments and refunds: `sb_record_payment`, `sb_refund_order`
  - contact messages: `sb_submit_inquiry`
  - reports: `sb_sales_report`
- Audit triggers.
- Storage buckets `sb-product-photos` and `sb-gallery-photos`, which anyone can read and only the owner can write.
- Realtime on orders, status history, payments and products.

### 2. Deploy the Edge Functions

```bash
npx supabase functions deploy sb-track-order --no-verify-jwt
npx supabase functions deploy sb-staff-admin --no-verify-jwt
```

Both functions check the caller themselves:

- **`sb-track-order`** needs the secret tracking token, or the signed-in customer who placed the order.
- **`sb-staff-admin`** needs a signed-in, active owner.

### 3. Auth settings

In **Authentication → URL Configuration**:

- Set **Site URL** to your live address.
- Add `https://<your-domain>/auth/callback` and `http://localhost:3000/auth/callback` to **Redirect URLs**.

Invitation, email confirmation and password reset links all come back through `/auth/callback`.

### 4. Create the first owner account

Nobody can sign up as an owner from the website. To make the first owner:

1. In **Authentication → Users → Add user**, create the owner's account with their real email and a strong password. Tick **Auto confirm**.
2. In the **SQL Editor**, run:
   ```sql
   select public.sb_bootstrap_owner('owner@example.com', 'Owner name');
   ```
   This works only once, while no owner exists. Only the database (SQL editor or service role) can run it; the website's API roles cannot.
3. Sign in at `/owner/login`.

### 5. Invite staff

Go to **Owner dashboard → Staff → Add a staff member**. You can email an invitation, or set a temporary password and share it in person.

Choose each person's permissions:

- **Record payments:** on by default.
- **Mark items sold out:** off by default.

Staff sign in at `/staff/login`. There is no public staff sign-up. From the same page, the owner can deactivate a staff member, which also blocks their sign-in, or revoke their access entirely.

---

## Before going live: owner checklist

These depend on the café's own information, so nothing here was invented:

- [ ] **Menu prices.** The starter items come from public listings and are saved as drafts, not published and not approved. Some have prices copied from an older public menu photo, marked *Price unverified*. They don't appear on the website until the owner does three things for each item:
  1. Confirms the name and price, or renames the "Option 1 / Option 2" placeholders to Hot/Iced or sizes.
  2. Ticks **Price approved**.
  3. Clicks **Publish**.
- [ ] **Photos.**
  - Upload real photos of the products, the homepage photo (in Settings) and the gallery.
  - Until you do, the site shows clearly labelled Unsplash stock photos. They are never presented as the café's own interior or exterior.
- [ ] **GCash.** Leave it off until you enter and verify the café's real GCash account name and number. The database refuses to turn GCash on without them. Staff mark a GCash order paid only after they see the money arrive.
- [ ] **Delivery.** It stays off. Public listings say takeaway, no delivery. Delivery can only be turned on after the owner ticks the confirmation box in Settings.
- [ ] **Text.** Review the About, background and homepage text in Settings.
- [ ] **Map pin.** Open **Visit us** and check that the pin is on the café. It comes from Google's own listing for "Stickybuns Cafe Guindulman", so no coordinates are typed by hand.

---

## How ordering works

1. **Choosing items.** The customer adds items and options to the cart, which lives in the browser.
2. **Checkout.** Checkout sends only product IDs, option IDs, quantities and notes. Prices and totals from the browser are never trusted.
3. **Placing the order.** `sb_place_order` runs in the database and:
   - checks the café is accepting orders;
   - checks the order type and payment method are enabled;
   - checks every item is published, approved and available;
   - prices the order from current approved prices;
   - adds the service fee;
   - rate-limits by phone number (5 orders in 15 minutes).

   It then saves the order with **name and price snapshots** for each item, so later price changes don't alter old orders.
4. **Confirmation.** The customer receives an order number such as `SB-261203-A1B2C` and a random 144-bit tracking token, shown once:
   - The database stores only the token's SHA-256 hash.
   - The browser keeps the token in the link's `#fragment`, which is never sent to servers, and in local storage.
5. **Tracking.** The tracking page calls the `sb-track-order` function and refreshes every 20 seconds. Signed-in customers can track their own orders without a token.
6. **Staff.** New orders appear on the staff screens through Realtime, with a chime. Staff then:
   - accept or reject the order, giving a reason;
   - move it through preparing and ready;
   - record the payment;
   - complete it. An order can't be completed before it is paid.

   Every change is written to `sb_order_status_history` and `sb_audit_logs` with the user and the time.

Order statuses are **pending → confirmed → preparing → ready → completed**, or **cancelled**. Payment status is tracked separately as **unpaid**, **paid** or **refunded**.

---

## Roles and security

| | Visitor | Customer | Staff | Owner |
|---|---|---|---|---|
| Read published menu, settings, gallery | ✓ | ✓ | ✓ | ✓ |
| Place an order and track it with its token | ✓ | ✓ | ✓ | ✓ |
| See own order history | | ✓ | | |
| See and process all orders, record payments* | | | ✓ | ✓ |
| Mark items sold out* | | | ✓ | ✓ |
| Change prices, publish, manage categories and gallery | | | | ✓ |
| Refunds, reports, transactions, settings, staff, activity log | | | | ✓ |

\* when the owner has given that staff member the permission.

Security is enforced in the database, not only by hiding buttons:

- **RLS and functions.** Every table has RLS. Orders, items, payments and history have no insert, update or delete rights for API roles, so all writes go through the checked functions.
- **Role changes.** A trigger stops anyone changing their own role or permissions. Only the owner can change staff permissions. No one can become an owner from the website.
- **Menu changes by staff.** A menu trigger limits staff to the availability switch.
- **Settings checks.** A settings trigger blocks GCash without verified details, and delivery without confirmation.
- **Grants.** `TRUNCATE` and other unused privileges are revoked from the API roles.
- **Server checks.** Owner and staff pages check the role on the server (`requireRole`), and every server action checks it again.
- **Inputs.** Inputs are validated with Zod. Search filters are sanitised. CSV exports neutralise spreadsheet formulas.

---

## Testing

```bash
npm run verify     # lint + type check + unit tests + production build
npm run test       # unit tests only (Vitest)
npm run test:db    # every migration + the SQL security tests on a throwaway PostgreSQL
npm run test:e2e   # browser tests (Playwright for Python) against a local Supabase stand-in
```

**Database tests.** `scripts/db-test.sh` starts a temporary PostgreSQL (or uses `DATABASE_URL`), loads a small
Supabase shim (`supabase/tests/shim`), applies every migration in order and runs each `supabase/tests/*_test.sql`.
Nothing touches the real project. The files:

- `rls_security_test.sql` (38 checks): server-side pricing, the tracking token, customers not seeing each other's
  orders, blocked role escalation, staff limits, payment before completion, owner-only refunds, price snapshots, audit
  logging.
- `menu_review_test.sql` (20 checks): approval needs real prices and real option names, the owner's save is atomic,
  staff, customers and visitors can't use it, unapproved prices never reach visitors.

Both also run in the Supabase SQL Editor: each rolls everything back and ends with `SB_TEST_RESULTS passed=N failed=0`.

**Browser tests.** `tests/e2e` uses Playwright for Python and `tests/e2e/mock-supabase.mjs`, a stand-in for the
Supabase API with sample data, so no test ever places a real order. Build against the stand-in first:

```bash
pip install -r tests/e2e/requirements.txt && python -m playwright install chromium
npm run mock &                                   # Supabase stand-in on port 54321
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock npm run build
npm run test:e2e                                 # starts `next start` on port 3200 if needed
```

They cover the customer order, sign-in protection and roles, the owner's bulk price approval (including the public
menu refreshing at once), zero-price and placeholder blocks, the staff board, and no sideways scrolling at 375 and
768 px.

GitHub Actions (`.github/workflows/ci.yml`) runs all of it on every push and pull request, with no production
credentials: lint, type check, unit tests, build and browser tests in one job, the database tests in another.

---

## Project structure

```
src/
  app/
    (site)/            public website, cart, checkout, tracking, customer account
    staff/             staff sign-in and dashboard (overview, orders, kitchen, history)
    owner/             owner sign-in and dashboard
    auth/              email link callback and password update
    actions/           server actions (public, auth, orders, staff, owner)
  components/          UI (site, staff, owner)
  lib/                 Supabase clients, auth, data, formatting, cart, reports, exports
  proxy.ts             session refresh and early redirects for protected areas
supabase/
  migrations/          database schema, RLS, functions, storage, seed drafts
  functions/           sb-track-order, sb-staff-admin (Deno)
  tests/               SQL security test
tests/                 Vitest unit tests
DESIGN.md              colours, type, spacing and hover rules
```

## Design

See `DESIGN.md`. The site uses:

- an ivory, espresso and caramel palette;
- Libre Caslon Display for headings and Figtree for text, both self-hosted under the SIL Open Font License;
- generous whitespace;
- subtle CSS-only hover transitions of about 240 ms, with no animation libraries, scroll effects or 3D.

Everything that works on hover also works by tap and keyboard. Reduced-motion settings are respected.
