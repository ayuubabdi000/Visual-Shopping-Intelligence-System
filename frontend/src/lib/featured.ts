// Featured products for the demo store home page.
// Copied exactly from artifacts/products.csv: the backend has no endpoint that lists products.
// Photos are served by the backend at /api/products/{id}/image.

import type { StoreProduct } from "@/lib/demo-store";

export const FEATURED: StoreProduct[] = [
  {
    product_id: 24218,
    name: "Nike Men Zoom Vomero Black Sports Shoes",
    category: "Footwear",
    article_type: "Sports Shoes",
    colour: "Black",
    gender: "Men",
    image_url: "/api/products/24218/image",
  },
  {
    product_id: 33847,
    name: "Puma Men Future Cat White Shoes",
    category: "Footwear",
    article_type: "Casual Shoes",
    colour: "White",
    gender: "Men",
    image_url: "/api/products/33847/image",
  },
  {
    product_id: 45262,
    name: "CASIO G-Shock Men Black Digital Watch G-7700-1DR G222",
    category: "Accessories",
    article_type: "Watches",
    colour: "Black",
    gender: "Men",
    image_url: "/api/products/45262/image",
  },
  {
    product_id: 37430,
    name: "Murcia Women Brown Handbag",
    category: "Accessories",
    article_type: "Handbags",
    colour: "Brown",
    gender: "Women",
    image_url: "/api/products/37430/image",
  },
  {
    product_id: 25876,
    name: "American Tourister Unisex Buzz Black Backpack",
    category: "Accessories",
    article_type: "Backpacks",
    colour: "Black",
    gender: "Unisex",
    image_url: "/api/products/25876/image",
  },
  {
    product_id: 48197,
    name: "United Colors of Benetton Men Black Sunglasses",
    category: "Accessories",
    article_type: "Sunglasses",
    colour: "Black",
    gender: "Men",
    image_url: "/api/products/48197/image",
  },
  {
    product_id: 19750,
    name: "Levi's Men Solid Black Tshirt",
    category: "Apparel",
    article_type: "Tshirts",
    colour: "Black",
    gender: "Men",
    image_url: "/api/products/19750/image",
  },
  {
    product_id: 44944,
    name: "United Colors of Benetton Women Navy Blue Dress",
    category: "Apparel",
    article_type: "Dresses",
    colour: "Navy Blue",
    gender: "Women",
    image_url: "/api/products/44944/image",
  },
  {
    product_id: 23149,
    name: "Quechua Men Warm Fleece Black Jacket",
    category: "Apparel",
    article_type: "Jackets",
    colour: "Black",
    gender: "Men",
    image_url: "/api/products/23149/image",
  },
  {
    product_id: 39149,
    name: "Aneri Women Red Kurtas",
    category: "Apparel",
    article_type: "Kurtas",
    colour: "Red",
    gender: "Women",
    image_url: "/api/products/39149/image",
  },
  {
    product_id: 50158,
    name: "Rocia Women Black Sequined Heels",
    category: "Footwear",
    article_type: "Heels",
    colour: "Black",
    gender: "Women",
    image_url: "/api/products/50158/image",
  },
  {
    product_id: 44132,
    name: "DKNY Women Be Delicious Perfume",
    category: "Personal Care",
    article_type: "Perfume and Body Mist",
    colour: "Green",
    gender: "Women",
    image_url: "/api/products/44132/image",
  },
];

/** One featured product's photo stands for each category tile. */
export const CATEGORY_TILES: { category: string; productId: number }[] = [
  { category: "Apparel", productId: 19750 },
  { category: "Footwear", productId: 24218 },
  { category: "Accessories", productId: 45262 },
  { category: "Personal Care", productId: 44132 },
];
