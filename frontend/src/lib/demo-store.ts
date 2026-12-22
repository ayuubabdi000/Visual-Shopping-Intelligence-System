// Everything simulated in the demo store lives here: name, prices, sizes and text search.
// The catalog has no prices, sizes or stock. Nothing on the site can be bought.

export const STORE_NAME = "Muuqaal Store";
export const CURRENCY = "USD";
export const DEMO_NOTICE = "Demo store for FECT Commerce Expo 2027. Prices are simulated and nothing can be bought.";

/** The fields a product needs in the store. Search results have these and more. */
export type StoreProduct = {
  product_id: number;
  name: string;
  category: string;
  article_type: string;
  colour: string;
  gender: string;
  image_url: string;
};

/** Keeps only the store fields, e.g. drops similarity scores before saving to the cart. */
export function toStoreProduct(product: StoreProduct): StoreProduct {
  const { product_id, name, category, article_type, colour, gender, image_url } = product;
  return { product_id, name, category, article_type, colour, gender, image_url };
}

export const STORE_CATEGORIES = ["Apparel", "Footwear", "Accessories", "Personal Care"] as const;

// --- Prices -------------------------------------------------------------------

type Range = readonly [min: number, max: number];

/** Whole-dollar ranges per product type, so a watch costs more than a pair of socks. */
const TYPE_RANGES: Record<string, Range> = {
  // Apparel
  Tshirts: [12, 30],
  Shirts: [18, 45],
  Tops: [14, 35],
  Kurtas: [18, 48],
  Kurtis: [15, 40],
  Dresses: [25, 75],
  Jeans: [30, 70],
  Trousers: [25, 60],
  Shorts: [12, 30],
  Skirts: [18, 45],
  "Track Pants": [18, 40],
  Capris: [15, 35],
  Leggings: [10, 25],
  Jackets: [40, 120],
  Sweaters: [25, 60],
  Sweatshirts: [22, 55],
  Blazers: [55, 140],
  Sarees: [30, 110],
  Dupatta: [10, 28],
  Nightdress: [15, 35],
  "Night suits": [18, 40],
  Socks: [4, 9],
  // Footwear
  "Sports Shoes": [45, 120],
  "Casual Shoes": [35, 90],
  "Formal Shoes": [45, 110],
  Heels: [30, 85],
  Flats: [20, 50],
  Sandals: [18, 50],
  "Sports Sandals": [20, 45],
  "Flip Flops": [8, 22],
  // Accessories
  Watches: [40, 180],
  Handbags: [30, 110],
  Clutches: [20, 60],
  Backpacks: [30, 90],
  "Laptop Bag": [35, 85],
  "Duffel Bag": [30, 80],
  Wallets: [15, 45],
  Belts: [12, 35],
  Sunglasses: [20, 90],
  Caps: [10, 25],
  Ties: [10, 30],
  Cufflinks: [12, 40],
  Earrings: [8, 40],
  Necklace: [15, 60],
  "Necklace and Chains": [15, 60],
  Bracelet: [10, 45],
  Ring: [10, 50],
  Scarves: [10, 30],
  Stoles: [12, 35],
  Mufflers: [10, 25],
  // Personal Care
  "Perfume and Body Mist": [20, 85],
  Deodorant: [5, 12],
  "Lipstick": [8, 25],
  "Lip Gloss": [6, 18],
  "Nail Polish": [4, 12],
  Kajal: [5, 14],
  Foundation: [12, 35],
};

/** Used when a product type has no range of its own. */
const CATEGORY_RANGES: Record<string, Range> = {
  Apparel: [15, 60],
  Footwear: [30, 100],
  Accessories: [10, 80],
  "Personal Care": [6, 40],
  "Sporting Goods": [12, 60],
  Home: [15, 45],
};

const FALLBACK_RANGE: Range = [10, 50];

/** Promotional items in the catalog, shown as "Not for sale". */
const NOT_FOR_SALE_CATEGORIES = new Set(["Free Items"]);

/** A fixed pseudo-random number per product ID, so a product always has the same price. */
function stableHash(id: number): number {
  let x = id >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

/** The simulated price in dollars (e.g. 24.99), or null when the product is not for sale. */
export function demoPrice(product: Pick<StoreProduct, "product_id" | "category" | "article_type">): number | null {
  if (NOT_FOR_SALE_CATEGORIES.has(product.category)) return null;
  const [min, max] = TYPE_RANGES[product.article_type] ?? CATEGORY_RANGES[product.category] ?? FALLBACK_RANGE;
  const dollars = min + (stableHash(product.product_id) % (max - min + 1));
  return dollars - 0.01;
}

const priceFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY });

export function formatPrice(amount: number): string {
  return priceFormat.format(amount);
}

// --- Sizes --------------------------------------------------------------------

const APPAREL_SIZES = ["S", "M", "L", "XL", "XXL"];
const FOOTWEAR_SIZES = ["39", "40", "41", "42", "43", "44", "45"];

/** Simulated sizes: apparel and footwear only. */
export function demoSizes(product: Pick<StoreProduct, "category">): string[] {
  if (product.category === "Apparel") return APPAREL_SIZES;
  if (product.category === "Footwear") return FOOTWEAR_SIZES;
  return [];
}

// --- Text search (featured products only) ------------------------------------

const compact = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** True when every word of the query appears in the product's name or details ("t-shirt" matches "Tshirt"). */
export function matchesText(product: StoreProduct, query: string): boolean {
  const haystack = compact(
    [product.name, product.article_type, product.colour, product.gender, product.category].join(" "),
  );
  const words = query.split(/\s+/).map(compact).filter(Boolean);
  return words.length > 0 && words.every((word) => haystack.includes(word));
}
