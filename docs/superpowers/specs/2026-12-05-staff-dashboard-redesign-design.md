# Staff and owner dashboard redesign

## Why
The owner finds the staff screens plain ("plain rajd kaayo"). Staff use them all day at the counter
to accept, prepare and hand over orders, so they must read at a glance and look like Stickybuns.

## Goals
- Orders readable at a glance: by status, without long scrolling.
- The look matches the public site (espresso, cream, caramel, rounded shapes).
- A dark "counter" screen for a tablet in the kitchen.

## Non-goals and anti-goals
- No change to how orders flow (accept, prepare, ready, complete), to permissions or to the database.
- Nothing that slows the board down or hides an action on touch screens.

## Approaches considered
- **A. Column board, icons, new sign-in.** Status columns side by side; tabs on phones.
- **B. Restyle only.** Colours and icons on the current one-column list.
- **C. Dark counter screen.** Full-screen dark board with big cards.

**Chosen: all three together** (the owner's pick): A's layout everywhere, B's colour and icon
treatment on every card and tile, and C as the Kitchen view.

## Design
- **Sign in (staff and owner; customer sign-in stays inside the public site):** split page. A food photo with a warm shade on the left and
  the form on the right; on phones the photo is a short strip above the form.
- **Sidebar (shared by staff and owner):** a line icon beside every link, the active link as a pill,
  and a "Live" dot (green when updates arrive, amber while reconnecting).
- **Overview (staff):** count tiles with an icon and a coloured top edge per status; "Waiting" is
  filled caramel when anything is waiting. The waiting orders follow as cards.
- **Incoming orders (board):** columns Waiting, Confirmed, Preparing, Ready side by side from tablet
  width up, each with its count and its own scroll. On phones, tabs with counts above one column.
- **Order cards:** a 4px colour strip on the left by status (amber waiting, purple confirmed, blue
  preparing, green ready), larger order number, the order type as an icon chip, and the next-step
  button full width at the bottom with the secondary actions beside it.
- **Kitchen view (counter mode):** dark chocolate background, big cards with item lines in large
  type, columns Confirmed / Preparing / Ready, and one big next-step button per card.
- **Owner overview:** the same tiles, cards and sidebar so both dashboards look alike.

## Left to the builder
Exact icon shapes, spacing, and the colour values of the status strips (within the palette).
