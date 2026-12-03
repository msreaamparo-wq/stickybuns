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

- **Radius:** 2px on buttons and inputs, 4px on images and cards. No pills, except for status badges.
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
  - On desktop, the wordmark is on the left, the links are centered, and Cart and Order Online are on the right.
  - On mobile, a menu button opens a sheet.
- **Footer:** chocolate background with cream text, in three columns: visit, hours and contact.
- **Status badge:** a small rounded pill with a tinted background and the status color.

## Imagery and icons

- Real Stickybuns photos uploaded by the owner come first.
- Until then, use clearly-labelled placeholder frames in cream with a line icon. Never use stock photos presented as the café.
- Icons are Lucide-style 1.5px line icons, drawn inline as SVG.
