# Stickybuns Cafe — Design System

Formal, quiet and warm, like a small independent café printed on good paper.
It has one memorable thing: the large Caslon wordmark in the hero. The rest stays calm.

The direction comes from the owner's brief (cream, ivory, espresso, caramel,
serif headings, editorial layout). It is not based on a library of real
reference sites.

## Color

| Token | Value | Role |
|---|---|---|
| `ivory` | `#FBF7F0` | Page background |
| `cream` | `#F2E8D8` | Alternate section background, card surface |
| `beige` | `#DCC9AC` | Borders, dividers, input outlines |
| `warmgray` | `#6F655C` | Secondary text and captions (5.6:1 on ivory) |
| `espresso` | `#3A2419` | Body text, headings, primary buttons (13:1 on ivory) |
| `chocolate` | `#22140D` | Footer background, primary button hover |
| `caramel` | `#9A5B22` | Accent: links, active nav indicator, focus ring (5.3:1 on ivory) |
| `caramel-soft` | `#C9945E` | Decorative only (never text on ivory) |
| `success` | `#3F6B45` | Ready / paid states |
| `warning` | `#8A5F0E` | Pending / unpaid states |
| `danger` | `#9B2F24` | Errors, cancelled |

The site has no dark mode. Dashboards use the same palette on ivory, with cream panels.

## Typography

- **Display:** Libre Caslon Display. Use it for H1, H2 and the wordmark only.
- **Body / UI:** Figtree, in weights 400, 500 and 600.
- **Type scale (rem / line height):**
  - 0.8125 / 1.4: meta
  - 0.9375 / 1.55: small
  - 1.0625 / 1.65: body
  - 1.25 / 1.5: lead
  - 1.75 / 1.25: H3
  - 2.5 / 1.1: H2
  - 3.5 / 1.05: H1
  - clamp(3.5, 9vw, 7.5) / 0.95: hero wordmark
- Use sentence case everywhere: no all-caps labels and no single italic word in a headline.
- Keep text measure at or below 68ch.

## Spacing

- The spacing scale is 4px based: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Section spacing is 96px on desktop and 64px on mobile.
- Content width is 1200px max, with gutters of 24px (mobile) and 40px (desktop).

## Shape and depth

- **Radius:** soft and rounded, so every page feels like one family.
  - Buttons, category filters and status badges: full pill (`999px`).
  - Inputs and small boxes: `--radius-xs` 10px. Cards and panels: `--radius-sm` 16px.
  - Large photos and the map: `--radius-lg` 24px.
- **Shadows:** there are two.
  - `lift`: `0 10px 30px -18px rgb(34 20 13 / 0.35)` for card hover only.
  - `panel`: `0 1px 0 rgb(34 20 13 / 0.06)` for dashboard panels.
- Hierarchy comes from hairline borders in beige, not from shadows.

## Motion (hover only)

- Duration is 240ms with ease `cubic-bezier(.2,.6,.2,1)`. Only these properties animate: color, background-color, border-color, box-shadow, transform and opacity.
- **Navigation:** the link color shifts to caramel, and a 1px underline grows from the left. The active link shows a static caramel underline.
- **Buttons:** the background darkens, and the button rises translateY(-1px) on hover and returns on :active. The focus ring is 2px caramel with a 2px offset.
- **Product images:** scale to 1.04 inside an overflow-hidden frame.
- **Cards:** the shadow changes from none to `lift` and the card rises translateY(-2px). Adding to the cart changes the button label to "Added" for 1.5s.
- **Gallery:** the image scales to 1.03, and an espresso overlay at 55% opacity fades in with the caption.
- There are no scroll animations, no auto-motion and no parallax. `prefers-reduced-motion` turns off transforms.
- Hover never hides an action: captions and buttons are always reachable on touch.

## Components

- **Primary button:** espresso fill with ivory text. Hover is chocolate. Disabled is beige fill with warmgray text.
- **Secondary button:** a 1px espresso outline with espresso text. Hover is a cream fill.
- **Quiet button:** caramel text with an underline on hover.
- **Input:** 1px beige border on an ivory fill. Focus is a caramel border plus the ring. The label always sits above the input.
- **Product card:** an image at 4:5, then the name (Figtree 600), the price in tabular figures, and a one-line description. The add button is always visible.
- **Header:**
  - On desktop: the wordmark on the left (it is the home link), Menu, About, Visit us and Contact
    centred, and Track order, Sign in (My orders when signed in) and a Cart pill on the right.
  - There is no "Order now" in the header: Menu is where people order. The home hero keeps its
    big "Order now" button.
  - On mobile: wordmark, Cart, and a menu button that opens Menu, About, Visit us, Contact,
    Track order and Sign in.
- **One place for the order:** the "Your order" panel on the menu page. Cart links go to
  `/menu#order`, which opens the panel (the full-screen order sheet on phones); `/cart` redirects there.
- **Track order:** opens this phone's latest order directly when there is one.
- **Page title with a photo** (Menu, About, Contact): the photo fills the full width under the header,
  with a warm shade (`.page-photo-shade`) and the title in ivory. The menu uses the shorter `compact` band.
  Pages without a photo keep a plain title on ivory.
- **Info card:** an icon in a cream circle, a short label, then the detail. Used for phone, address and hours.
- **Order steps:** five cream cards, each with its number in a circle. Only on the home page.
- **Footer:** chocolate background with cream text, kept slim: logo and tagline, Track an order and
  Sign in, then address, phone and Instagram; staff and owner sign-in in the bottom bar. Hours and
  the map are not repeated here.
- **Page rhythm:** dark only at the top (hero photo) and the bottom (footer). Sections in between
  alternate ivory and cream, never dark, so scrolling stays calm.
- **Delivery location:** a full-screen map that opens at the phone's GPS, in satellite view (Esri
  World Imagery with place names) with a street-map switch, a fixed pin in the middle, a
  "My location" button and a "Use this location" button.
- **Dine-in:** no table number is asked; staff bring the order to the customer.
- **Status badge:** a small rounded pill with a tinted background and the status color.
- **Staff screens:** one colour per order status (`src/lib/status-tone.ts`), from the palette only:
  waiting light caramel `#c9945e`, confirmed caramel `#9a5b22`, preparing espresso `#3a2419`,
  ready green `#3f6b45`. No purple or blue anywhere. Order cards carry a 5px strip in that
  colour and a full-width next-step button. The board shows status columns from tablet width up
  and pill tabs with counts on phones. The overview has count tiles with a coloured top edge; the
  Waiting tile fills amber when anything waits. "Live" is a green pill (amber while reconnecting).
- **Order boxes (board and overview):** every box is the same size (`OrderSummaryCard`): short number
  and time, type and payment, name, a one-line item summary, the total and one next-step button.
  Tapping a box opens every detail in a panel from the right (full screen on phones): phone and
  call, items with notes and prices, order note, payment and reject/cancel.
- **Kitchen view:** the same light palette as the other staff pages: cream columns (To make,
  Preparing, Ready), white cards with large item text and one espresso button per card.
- **Dashboard sidebar:** a line icon on every link (`src/components/nav-icons.tsx`), active link as a pill,
  and a profile card at the bottom: initials in a cream circle, name, role with a person icon,
  and a full-width Sign out pill button (in red).
- **Staff and owner sign-in:** a food photo with the wordmark on the left, the form on the right;
  a short photo strip above the form on phones. Customer sign-in stays inside the public site.

## Imagery and icons

- Real Stickybuns photos uploaded by the owner come first.
- Until then, representative food photos (Unsplash, listed in IMAGE_ATTRIBUTIONS.md) may be used, with a note that they show similar drinks and bakes. Never use stock photos of interiors or people presented as the café.
- Icons are Lucide-style 1.5px line icons, drawn inline as SVG.
