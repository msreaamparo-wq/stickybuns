/**
 * Representative food and drink photographs (Unsplash License: free to use, no attribution
 * required). They show what a kind of drink or bake looks like until the owner uploads real
 * Stickybuns photos, which always take precedence. Sources are listed in IMAGE_ATTRIBUTIONS.md
 * instead of captions on the page. Pages that use them say they are representative.
 */
export type StockPhoto = { src: string; alt: string };

const u = (id: string, w = 1400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const p = (id: string, alt: string): StockPhoto => ({ src: u(id), alt });

/** Photos used on the landing, about and gallery pages. */
export const STOCK = {
  latte: p("photo-1763647872237-c76e660cf38b", "A latte with latte art beside fresh croissants"),
  coffeeAndBreads: p("photo-1515823662972-da6a2e4d3002", "A cup of coffee surrounded by freshly baked breads"),
  cinnamonRolls: p("photo-1764281469526-e1c378515e6f", "Glazed cinnamon rolls on a plate"),
  croissants: p("photo-1623334044303-241021148842", "A tray of golden croissants"),
  coffeeAndCake: p("photo-1467189386127-c4e5e31ee213", "Coffee beside a plate of sliced cake"),
  breadShelf: p("photo-1568254183919-78a4f43a2877", "Breads on a display shelf"),
  latteTop: p("photo-1529892485617-25f63cd7b1e9", "A café latte seen from above on a table"),
  tarts: p("photo-1583338917451-face2751d8d5", "Fruit tarts in a bakery display"),
} satisfies Record<string, StockPhoto>;

/** One photo per menu item, matched to what the item is (hot or iced, frappe, matcha, pastry, cake). */
const PRODUCT_PHOTOS: Record<string, [id: string, alt: string]> = {
  // Coffee
  espresso: ["photo-1572286258217-40142c1c6a70", "An espresso in a cup on a saucer"],
  americano: ["photo-1514432324607-a09d9b4aefdd", "A mug of black coffee"],
  "classic latte": ["photo-1509042239860-f550ce710b93", "A latte in a mug"],
  "flat white": ["photo-1512568400610-62da28bc8a13", "A flat white with heart latte art, from above"],
  cappuccino: ["photo-1632845407875-10b4d85e6bf8", "A cappuccino on a saucer"],
  "spanish latte": ["photo-1461023058943-07fcbe16d735", "An iced latte in a glass"],
  "caramel latte": ["photo-1506372023823-741c83b836fe", "A latte on a saucer"],
  "mocha latte": ["photo-1618576230663-9714aecfb99a", "A mocha in a white mug"],
  "vanilla latte": ["photo-1511920170033-f8396924c348", "A latte with coffee beans, from above"],
  "salted caramel": ["photo-1764298490445-6add12301888", "Iced coffee with milk in a glass"],
  "oat milk latte": ["photo-1592663527359-cf6642f54cff", "Milk poured into an iced coffee"],
  "matcha latte": ["photo-1515823064-d6e0c04616a7", "A matcha latte in a white cup"],
  // Frappes
  "mocha frappe": ["photo-1696487773677-c0c8061fe3d2", "A chocolate frappe topped with cream"],
  "vanilla frappe": ["photo-1718267050202-9b1b6bfb8545", "A blended drink topped with whipped cream"],
  "caramel frappe": ["photo-1718267050383-04a8f3df5335", "A frappe topped with whipped cream"],
  "salted caramel frappe": ["photo-1637178035575-b0dcbd28a09b", "A blended drink with caramel drizzle"],
  "coffee frappe": ["photo-1534449369274-82e4ad08bf35", "A blended coffee in a glass with a straw"],
  // Barista specials
  "honey americano": ["photo-1610889556528-9a770e32642f", "Black coffee in a glass cup on a saucer"],
  "tropical island": ["photo-1761673930163-8d3d6d73cd7a", "An iced coffee drink in a glass"],
  "yellow citrus": ["photo-1753700281029-b3d15df20ec4", "An iced coffee in a tall glass"],
  "tonic coffee": ["photo-1593412323862-55bd8bb39099", "An espresso tonic in a clear glass"],
  "espresso martini": ["photo-1607687633950-c745bdb4da70", "An espresso drink in a stemmed glass"],
  edelflowericano: ["photo-1583165278997-0250ea5d72e2", "Espresso poured into a glass at the machine"],
  "white mocha": ["photo-1785037358154-1c32247ee9da", "A white mocha with swan latte art"],
  "americano breve": ["photo-1596078841242-12f73dc697c6", "A coffee in a cup on a saucer"],
  "sea salt cream": ["photo-1778430397340-2ca8a57675b3", "A tall iced coffee topped with cream"],
  "caramel macchiato": ["photo-1760662018512-e881f06d0fe0", "An iced coffee with caramel drizzle"],
  "brown sugar latte": ["photo-1760163178873-7644a924519e", "A latte with latte art on a saucer"],
  "rose latte": ["photo-1761783768352-e7f42bfa9988", "A latte with latte art in a white cup"],
  "butterscotch latte": ["photo-1760306081298-93e10f2be897", "A latte with latte art"],
  "ube latte": ["photo-1745725247846-12a3e3109bbf", "A purple iced ube drink"],
  "white citrus": ["photo-1549652127-2e5e59e86a7a", "An iced drink in a clear cup"],
  "dirty matcha": ["photo-1749280447307-31a68eb38673", "An iced matcha latte with a straw"],
  "brown sugar shaken espresso": ["photo-1517701550927-30cf4ba1dba5", "An iced shaken coffee in a glass"],
  "caramel ginger mocha": ["photo-1775210727440-ed35585f7ce5", "A latte with heart art on a wooden table"],
  "chocostachio latte": ["photo-1578314675249-a6910f80cc4e", "An iced coffee in a cup with a straw"],
  // Pastries
  croissants: ["photo-1599940778173-e276d4acb2bb", "A croissant on a white plate"],
  "almond croissants": ["photo-1710220988376-16dbd51fd1de", "Croissants topped with almonds"],
  "banana loaf": ["photo-1767065887793-f68f736ea9d6", "Slices of banana bread on a board"],
  sandwiches: ["photo-1528736235302-52922df5c122", "A sandwich with cheese on a plate"],
  pastries: ["photo-1568254183919-78a4f43a2877", "Pastries and breads on a display shelf"],
  "chocolate custard": ["photo-1673551494277-92204546b504", "Bowls of chocolate custard"],
  // Cakes
  cakes: ["photo-1571115177098-24ec42ed204d", "A layered cake"],
  "cake slices": ["photo-1517427294546-5aa121f68e8a", "A slice of chocolate cake with a fork"],
  cakesicles: ["photo-1767129788040-7224b261ab0d", "Chocolate-coated cake on sticks"],
};

/** Fallback by category for items added later without a photo of their own. */
const CATEGORY_PHOTOS: Record<string, [string, string]> = {
  coffee: ["photo-1509042239860-f550ce710b93", "A latte in a mug"],
  frappe: ["photo-1534449369274-82e4ad08bf35", "A blended coffee in a glass"],
  barista: ["photo-1760662018512-e881f06d0fe0", "An iced coffee with caramel drizzle"],
  pastr: ["photo-1623334044303-241021148842", "A tray of croissants"],
  cake: ["photo-1517427294546-5aa121f68e8a", "A slice of chocolate cake"],
};

/**
 * The representative photo for a menu item: matched by name, else by its category.
 * Returns null when nothing fits, so the card shows the category drawing instead.
 */
export function productPhoto(name: string, categoryName?: string | null, width = 900): StockPhoto | null {
  const hit = PRODUCT_PHOTOS[name.trim().toLowerCase()];
  if (hit) return { src: u(hit[0], width), alt: hit[1] };
  const cat = (categoryName ?? "").toLowerCase();
  const key = Object.keys(CATEGORY_PHOTOS).find((k) => cat.includes(k));
  if (!key) return null;
  const [id, alt] = CATEGORY_PHOTOS[key];
  return { src: u(id, width), alt };
}

/** The product's own photo if the owner uploaded one, else its representative photo. */
export function displayImage(product: { name: string; image_url: string | null }, categoryName?: string | null) {
  if (product.image_url) return { src: product.image_url, alt: product.name, representative: false };
  const photo = productPhoto(product.name, categoryName);
  return photo ? { ...photo, representative: true } : null;
}

/** Every photo source, for IMAGE_ATTRIBUTIONS.md and tests. */
export const ALL_PRODUCT_PHOTO_IDS = Object.fromEntries(Object.entries(PRODUCT_PHOTOS).map(([k, [id]]) => [k, id]));
