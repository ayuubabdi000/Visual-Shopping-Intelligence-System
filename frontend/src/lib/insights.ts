// Turns raw search results into shopper-friendly labels for the UI.

import type { SearchResult } from "@/lib/api";

/** Catalog labels that describe a promotion, not a product. */
const JUNK_ARTICLE_TYPES = new Set(["Free Gifts"]);

/** The product's type as a shopper would read it; promotional or missing labels are left out. */
export function displayType(result: Pick<SearchResult, "article_type">): string | null {
  if (!result.article_type || JUNK_ARTICLE_TYPES.has(result.article_type)) return null;
  return result.article_type;
}

export type Band = "Great match" | "Good match" | "Fair match";

// Raw similarity scores cluster between 0.80 and 0.96; these cut-offs come from scores seen in testing.
const STRONG_FROM = 0.9;
const MODERATE_FROM = 0.82;
const SCALE_FLOOR = 0.7;

export function bandOf(score: number): Band {
  if (score >= STRONG_FROM) return "Great match";
  if (score >= MODERATE_FROM) return "Good match";
  return "Fair match";
}

/** The similarity score as a whole-number percentage, e.g. 0.857 → 86. */
export function matchPercent(score: number): number {
  return Math.round(Math.min(1, Math.max(0, score)) * 100);
}

/** Bar fill (0–1), rescaled to the range real scores fall in. */
export function barFill(score: number): number {
  return Math.min(1, Math.max(0, (score - SCALE_FLOOR) / (1 - SCALE_FLOOR)));
}

export type Sample = { id: number; label: string; file: string };

/** Example photos (not in the search catalog) from the same dataset. */
export const SAMPLES: Sample[] = [
  { id: 33822, label: "Sneaker", file: "/samples/33822.jpg" },
  { id: 16957, label: "Sunglasses", file: "/samples/16957.jpg" },
  { id: 30039, label: "Watch", file: "/samples/30039.jpg" },
  { id: 47957, label: "Handbag", file: "/samples/47957.jpg" },
  { id: 53759, label: "T-shirt", file: "/samples/53759.jpg" },
  { id: 39716, label: "Dress", file: "/samples/39716.jpg" },
];
