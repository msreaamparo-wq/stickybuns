# Stickybuns Cafe — logo guidelines

## The idea

**The Spiral S.** A cinnamon roll, seen from above, unwinds into the S of Stickybuns. The brand's initial *is* the product the café is named after: one mark that says "freshly baked" without drawing a cup, a bean or a cartoon bun.

The S is drawn like a calligraphic serif letter: a hairline at the centre of the roll, swelling to its heaviest stroke along the spine, with ball terminals at both ends, so it sits naturally beside the Libre Caslon Display wordmark.

The brand name is always written **Stickybuns Cafe**.

## Logo files (`public/brand/`)

| File | Use |
|---|---|
| `logo-primary.svg` / `.png` | Stacked logo: symbol, Stickybuns, CAFE. Signage, packaging, print, menus |
| `logo-secondary.svg` / `.png` | Horizontal one-line logo. Website header, receipts, narrow spaces |
| `logo-secondary-reversed.svg` | Horizontal logo for chocolate backgrounds (website footer) |
| `logo-horizontal-two-line.svg` | Horizontal with CAFE under the name, for larger horizontal uses (shop banner) |
| `logo-icon.svg` / `.png` | The Spiral S alone, transparent |
| `logo-monogram.svg` | The S inside a double ring: stamps, box seals, cup stickers |
| `logo-social.svg` / `.png` | Square profile picture (1080 × 1080) |
| `logo-app-icon.svg` | Rounded-square app icon |
| `logo-monochrome.svg`, `logo-primary-monochrome.svg` | One colour (chocolate) for single-colour printing, embossing, stamps |
| `logo-monochrome-white.svg` | One colour white, for photos and dark materials |

Website icons (in `src/app/`): `icon.svg` and `favicon.ico` use a **small-size cut** of the S (heavier strokes, tighter frame) so it stays readable at 16 px; `apple-icon.png` is the 180 px home-screen icon.

All SVGs are outlined paths: no live text, no gradients, shadows or effects. Edit them in any vector editor.

## Colour

| Name | HEX | RGB | Role |
|---|---|---|---|
| Deep chocolate | `#2B1A10` | 43, 26, 16 | Wordmark, text, dark backgrounds |
| Rich caramel | `#9A5B22` | 154, 91, 34 | The Spiral S and CAFE on light backgrounds |
| Golden caramel | `#C9945E` | 201, 148, 94 | The Spiral S and CAFE on dark backgrounds |
| Buttery beige | `#ECD9BD` | 236, 217, 189 | Supporting surfaces, packaging |
| Warm cream | `#F6EEE1` | 246, 238, 225 | Main background; wordmark on dark |

Measured contrast (WCAG): chocolate on cream 14.5:1 · caramel on cream 4.7:1 · golden caramel on chocolate 6.3:1 · cream on chocolate 14.5:1.

Caramel on beige is 3.9:1: fine for the large symbol, but use the **chocolate** logo on beige when the logo is small.

For print, ask the printer to match these HEX values (or the nearest Pantone they propose) and approve a proof: screen colours shift on paper.

## Typography

- **Wordmark:** Libre Caslon Display (Regular), converted to outlines. The S is custom: never retype it in the font.
- **CAFE:** Figtree Medium, capitals, tracked +30% (one line) or +50% (stacked).
- Both fonts are under the SIL Open Font License, which allows use in logos.
- The website keeps using the same pair: Libre Caslon Display for headings, Figtree for text.

## Clear space

Keep clear space around the logo equal to the **height of the S's spiral (the roll)** on every side. Nothing (text, edges, other logos) enters it.

## Minimum sizes

| Version | Screen | Print |
|---|---|---|
| Horizontal logo | 110 px wide | 30 mm wide |
| Stacked logo | 90 px wide | 22 mm wide |
| Spiral S / favicon | 16 px (small-size cut) | 6 mm |

Below these sizes, use the Spiral S alone.

## Approved backgrounds

- Cream, ivory or white: full-colour logo (chocolate + caramel)
- Beige: full colour when large, chocolate one-colour when small
- Chocolate: reversed logo (cream + golden caramel)
- Photos: one-colour white or chocolate, only on a calm, even part of the photo

## Don't

- Don't redraw, retype or replace the Spiral S with an ordinary S
- Don't stretch, squash, rotate or outline the logo
- Don't add shadows, gradients, glows or 3D effects
- Don't change the colours outside this palette, or swap which part is caramel
- Don't place the logo on busy photos or low-contrast colours
- Don't put the logo in a box or badge other than the provided app icon, social square and monogram
- Don't use any other business name with this logo: it is always **Stickybuns Cafe**

## Notes

- Trademark: this is an original drawing, but no trademark search has been done. Before registering it, have a professional search done (IPOPHL in the Philippines).
- Masters are built from code in the design session, with the geometry described above; the SVGs in this folder are the source of truth.
