# What the website still needs from the café

The website can't invent any of this. Until each item is answered, the site shows only what
is confirmed: items without an approved price say "Price to be confirmed" and can't be ordered
online, and nothing is described or photographed as the café's own unless it is.

Most answers go straight into the owner dashboard. `docs/menu-records-template.csv` lists all
45 menu records, so the owner can fill it in on paper or in a spreadsheet first.

| # | What we need | Where it goes | Why it matters |
|---|---|---|---|
| 1 | **Today's price for every item** you sell (all 45 records). The draft prices came from an old public menu photo and may be out of date. | Owner → Menu → Review prices | Only approved items can be ordered online. Nothing is approved for you. |
| 2 | **The real choices for 16 items** that still show "Option 1", "Option 2" (sizes, or hot and iced, only if you offer them), each with its price. | Review prices (rename the options) | A customer can't choose "Option 2". These items can't be approved until renamed. |
| 3 | **What "Cakes", "Pastries", "Sandwiches" and "Cake Slices" mean.** Each looks like a whole category. Is it one item with one price, or several items (which flavours, which sandwiches)? | Review prices, or Add menu item | Customers order specific things. Rename, split into real items, or hide each one. |
| 4 | **Sticky buns:** do you sell them? If yes, the name you use, the price, any choices, and a short description. | Review prices → Start a sticky bun draft | The café is named after them, but none is on the menu. The draft stays hidden until you publish it. |
| 5 | **Short descriptions** (optional), only for what you can confirm. Mention ingredients or allergens only if you're sure. | Review prices (Description) | Shown under each item. Empty is fine; a wrong ingredient isn't. |
| 6 | **Your own photos of menu items.** | Owner → Menu → item → Photo | The menu now shows similar stock photos (labelled as such) or drawings. Yours replace them. |
| 7 | **Photos of the café itself** (inside and outside), if you'd like them shown. | Owner → Gallery | The Gallery link stays hidden and About shows no photo until you add real ones. |
| 8 | **The owner's email address** for the owner account. You create the account and choose the password; nobody else sees it. | See `docs/MANUAL_STEPS.md` (owner account) | There is no owner account yet, so nobody can approve prices or see orders. |
| 9 | **Staff:** name and email for each person who will take orders, and whether they may record payments and mark items sold out. | Owner → Staff (each person gets an invitation email) | The order board needs at least one signed-in person during opening hours. |
| 10 | **Business details check:** the opening hours shown on the site, address, phone, Instagram, and the exact map location. | Owner → Settings | Pickup times, "Open now" and the map all follow these. |
| 11 | **Payments:** cash only, or GCash too? For GCash: account name, number and QR code. | Owner → Settings (only after you confirm) | GCash stays off until real details are entered. The database refuses GCash without them. |
| 12 | **Delivery:** do you deliver? If yes, the area you cover and the fee. | Owner → Settings (delivery, area, fee) | Delivery stays off until you confirm the area and fee. |
| 13 | **Order alerts by SMS or Messenger:** wanted or not? If yes, which provider and monthly budget. | Developer, then Settings | Today staff get a sound on the order board and can tap "Text customer" (free, from their own phone). Paid alerts stay off. |

## Already done for you

- Prices can't be approved at zero, below zero, with placeholder option names, or by anyone but the owner.
- Every price change and approval is saved in the activity log with the account and time.
- The homepage and menu only offer "Order now" when something can actually be ordered.
