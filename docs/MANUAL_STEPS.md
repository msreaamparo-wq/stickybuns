# Manual steps for Supabase and Vercel

These need someone with access to the Supabase and Vercel accounts. Nothing here was done
automatically, and nothing was changed in production while preparing this branch.

## 1. Release order (do not skip ahead)

1. **Apply the new migration** `supabase/migrations/20261205035231_sb_menu_review.sql`.
   It adds the approval rule, the owner's atomic save (`sb_save_menu_items`) and the optional
   `menu_group` column. It changes no existing rows: no price is set, approved or removed.
   - It was tested on a throwaway database (58 of 58 SQL tests) and dry-run on the live
     project inside a transaction that was rolled back (20 of 20); nothing was kept.
   - Apply it with the Supabase connector, `npx supabase db push`, or by pasting the file into
     the SQL Editor.
2. **Push the branch** `audit-remediation` and open the Vercel preview. Check the menu, the
   owner's Review prices page and an order.
3. **Merge to `main`** to deploy production.

The code needs the migration first: the owner's item form and Review prices page call
`sb_save_menu_items`. Visitors' pages keep working either way.

## 2. Supabase dashboard

### Leaked password protection (not on yet)

The security advisor reports it as disabled. Supabase checks new passwords against
HaveIBeenPwned. **It is available on the Pro plan and above** (Supabase docs, Password
security). On the Pro plan:

1. Open **Authentication → Sign In / Providers → Email** (or **Authentication → Policies →
   Password security**, depending on the dashboard version).
2. Turn on **Prevent use of leaked passwords**.

On the Free plan, set the next best thing in the same place: **minimum length 10**, and
require **digits, lowercase, uppercase and symbols**. Existing users keep signing in; the
rule applies to new and changed passwords.

### URL configuration

**Authentication → URL Configuration**

- Site URL: `https://stickybuns.vercel.app` (or the café's own domain once it has one)
- Redirect URLs:
  - `https://stickybuns.vercel.app/**`
  - `https://stickybuns-git-*-rea-amparos-projects.vercel.app/**` (preview deployments)
  - `http://localhost:3000/**` (local development)

Email confirmation, staff invitations and password resets all return through `/auth/callback`.

### The first owner account

No owner exists yet. Nobody can become owner from the website. Use the café owner's **real**
email; nobody else should know the password.

1. **Authentication → Users → Add user**: the owner's email and a strong password (or "Send
   invitation" so the owner sets it), with **Auto confirm** ticked.
2. **SQL Editor**:
   ```sql
   select public.sb_bootstrap_owner('<owner email>', '<owner name>');
   ```
   It works once, only while no owner exists, and only from the SQL Editor (the website's API
   roles can't call it).
3. The owner signs in at `/owner/login`.

### Staff

The owner adds staff at **Owner → Staff**. Invitations go through the `sb-staff-admin` Edge
Function, which keeps the service-role key inside Supabase. If inviting fails, check that the
function is deployed: `npx supabase functions deploy sb-staff-admin --no-verify-jwt`.

### Advisor findings that are expected

The security advisor also lists `SECURITY DEFINER` functions callable by visitors or signed-in
users. For the `sb_` functions this is by design:

- `sb_place_order`, `sb_track_order`, `sb_submit_inquiry`, `sb_menu_pending`: public on purpose,
  each validates its own input and returns only what a visitor may see.
- `sb_is_owner`, `sb_is_staff_or_owner`, `sb_can_edit_menu`, `sb_can_record_payments`,
  `sb_current_role`: used inside the RLS policies, so visitors must be able to call them. They
  only answer about the caller.
- The other functions and the `rsvp_*` tables in the list belong to other apps that share this
  Supabase project. They were not changed.

## 3. Vercel

- **Region:** `vercel.json` sets `"regions": ["sin1"]` (Singapore, next to the database in
  `ap-southeast-1`). It takes effect on the next deployment. To check, load a signed-in page
  (for example `/owner/login`) and look at the `x-vercel-id` response header: the function part
  should read `sin1` instead of `iad1`.
- **Environment variables** (Production and Preview): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL=https://stickybuns.vercel.app`.
  Never add the service-role key.
- Leave `NOTIFY_SMS_ENABLED` and `NOTIFY_MESSENGER_ENABLED` unset (see `docs/NOTIFICATIONS.md`).

## 4. After the deployment: measure

The local measurements are in the final report. Real response times can only be measured on
Vercel. On the preview, and again on production:

```bash
for p in / /menu /about; do
  curl -s -o /dev/null -w "$p  ttfb=%{time_starttransfer}s  size=%{size_download}B\n" https://stickybuns.vercel.app$p
done
curl -sI https://stickybuns.vercel.app/menu | grep -i -E "x-vercel-cache|x-vercel-id|cache-control"
```

Public pages should answer from the cache (`x-vercel-cache: HIT` after the first visit).
