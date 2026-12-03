/**
 * Temporary, licensed stock photographs (Unsplash License) used only until the owner uploads
 * real Stickybuns photos. They are always labelled as stock photos on the page and are never
 * presented as the café's own interior, exterior or products. All were published before 2022.
 */
export type StockPhoto = { src: string; alt: string; credit: string; page: string };

const u = (id: string, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

export const STOCK = {
  latte: {
    src: u("photo-1541167760496-1628856ab772"),
    alt: "A barista pouring latte art into a cup",
    credit: "Fahmi Fakhrudin on Unsplash",
    page: "https://unsplash.com/photos/person-making-latte-art-nzyzAUsbV0M",
  },
  latteTop: {
    src: u("photo-1529892485617-25f63cd7b1e9"),
    alt: "A café latte seen from above on a table",
    credit: "Nathan Dumlao on Unsplash",
    page: "https://unsplash.com/photos/aerial-photography-of-cafe-latte-on-table-ikU3J1nr52w",
  },
  croissants: {
    src: u("photo-1623334044303-241021148842"),
    alt: "A tray of golden croissants",
    credit: "Conor Brown on Unsplash",
    page: "https://unsplash.com/photos/a-bunch-of-croissants-that-are-on-a-table-sqkXyyj4WdE",
  },
  croissantPlate: {
    src: u("photo-1599940778173-e276d4acb2bb"),
    alt: "A croissant on a white plate",
    credit: "Jocelyn Morales on Unsplash",
    page: "https://unsplash.com/photos/brown-bread-on-white-ceramic-plate-qqIj5pV48-s",
  },
  breadShelf: {
    src: u("photo-1568254183919-78a4f43a2877"),
    alt: "Breads on a display shelf",
    credit: "Yeh Xintong on Unsplash",
    page: "https://unsplash.com/photos/breads-in-display-shelf-go3DT3PpIw4",
  },
  tarts: {
    src: u("photo-1583338917451-face2751d8d5"),
    alt: "Fruit tarts in a bakery display",
    credit: "Ulysse Pointcheval on Unsplash",
    page: "https://unsplash.com/photos/bakery-display-with-fruit-tarts-1WmlAiYgnoI",
  },
} satisfies Record<string, StockPhoto>;
