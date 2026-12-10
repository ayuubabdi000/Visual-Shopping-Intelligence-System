// Turns raw search results into honest, explainable judgements for the UI.
// Reliability figures come from the engine test in docs/tracker.md (Precision@5 on held-out images).

import type { SearchResult } from "@/lib/api";

export type DepartmentId = "footwear" | "eyewear" | "clothing" | "accessories" | "care" | "other";

export type Department = {
  id: DepartmentId;
  name: string;
  code: string;
  /** One line on how far to trust the model here, from docs/tracker.md */
  reliability: string;
  /** Overall trust level used to decide whether to warn */
  trust: "high" | "mixed" | "low" | "unmeasured";
};

export const DEPARTMENTS: Department[] = [
  { id: "footwear", name: "Footwear", code: "F", reliability: "Right type for shoes 8–10 in 10, sandals 2 in 10", trust: "mixed" },
  { id: "eyewear", name: "Eyewear & Watches", code: "E", reliability: "Right type for sunglasses 9 in 10, watches 8 in 10", trust: "high" },
  { id: "clothing", name: "Clothing", code: "C", reliability: "Weak: look-alike garments mixed up, 1–3 in 10 right", trust: "low" },
  { id: "accessories", name: "Accessories", code: "A", reliability: "Right type for socks 9 in 10; the rest untested", trust: "unmeasured" },
  { id: "care", name: "Personal Care", code: "P", reliability: "Weak: perfume 1 in 10 right", trust: "low" },
  { id: "other", name: "Other & unlabelled", code: "O", reliability: "Untested, including “Free Gifts”", trust: "unmeasured" },
];

/** Precision@5 per article type, measured on held-out images (docs/tracker.md). */
export const ARTICLE_PRECISION: Record<string, number> = {
  "Formal Shoes": 0.96,
  Sunglasses: 0.92,
  Socks: 0.92,
  Watches: 0.78,
  "Sports Shoes": 0.78,
  Tops: 0.29,
  Dresses: 0.24,
  Sandals: 0.24,
  "Track Pants": 0.07,
  "Perfume and Body Mist": 0.07,
};

export const OVERALL_PRECISION = 0.54;

/** Catalog labels that describe a promotion, not a product. */
const JUNK_ARTICLE_TYPES = new Set(["Free Gifts"]);

export function departmentOf(result: Pick<SearchResult, "category" | "article_type">): Department {
  const find = (id: DepartmentId) => DEPARTMENTS.find((d) => d.id === id)!;
  if (result.article_type === "Sunglasses" || result.article_type === "Watches") return find("eyewear");
  switch (result.category) {
    case "Footwear":
      return find("footwear");
    case "Apparel":
      return find("clothing");
    case "Accessories":
      return find("accessories");
    case "Personal Care":
      return find("care");
    default:
      return find("other");
  }
}

/** The product's type as a shopper would read it; promotional or missing labels read as "Unlabelled". */
export function displayType(result: SearchResult): string {
  if (!result.article_type || JUNK_ARTICLE_TYPES.has(result.article_type)) return "Unlabelled";
  return result.article_type;
}

/** The catalog's own label when we replaced it, so the replacement stays explainable. */
export function catalogLabelNote(result: SearchResult): string | null {
  return result.article_type && JUNK_ARTICLE_TYPES.has(result.article_type)
    ? `Catalog label: ${result.article_type}`
    : null;
}

export type Band = "Strong" | "Moderate" | "Weak";

// Raw cosine scores cluster between 0.80 and 0.96, so a raw percentage makes every match look strong.
// These cut-offs come from scores seen in testing; they are a heuristic until a labelled test set exists.
const STRONG_FROM = 0.9;
const MODERATE_FROM = 0.82;
const SCALE_FLOOR = 0.7;

export function bandOf(score: number): Band {
  if (score >= STRONG_FROM) return "Strong";
  if (score >= MODERATE_FROM) return "Moderate";
  return "Weak";
}

/** Bar fill (0–1), rescaled to the range real scores fall in. */
export function barFill(score: number): number {
  return Math.min(1, Math.max(0, (score - SCALE_FLOOR) / (1 - SCALE_FLOOR)));
}

export type Tally = { department: Department; count: number };

export type Verdict = {
  band: Band;
  /** What the top five agree the photo is, or null when they disagree */
  lookType: string | null;
  lookDepartment: Department | null;
  /** Distinct types among the top five, for the disagreement notice */
  topTypes: string[];
  tallies: Tally[];
  /** A calm warning when the result should be trusted less */
  caution: string | null;
};

export function buildVerdict(results: SearchResult[]): Verdict | null {
  if (results.length === 0) return null;

  const ranked = [...results].sort((a, b) => a.rank - b.rank);
  const topFive = ranked.slice(0, 5);

  const typeCounts = new Map<string, number>();
  for (const result of topFive) {
    const type = displayType(result);
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
  }
  const [leadType, leadCount] = [...typeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const agreed = leadCount >= 3;
  const leadResult = topFive.find((r) => displayType(r) === leadType)!;
  const lookDepartment = agreed ? departmentOf(leadResult) : null;

  const tallies = DEPARTMENTS.map((department) => ({
    department,
    count: ranked.filter((r) => departmentOf(r).id === department.id).length,
  }));

  let caution: string | null = null;
  const precision = agreed ? ARTICLE_PRECISION[leadType] : undefined;
  if (!agreed) {
    caution = `Your top five matches disagree on what this is (${[...typeCounts.keys()].join(", ")}). Treat them as loose suggestions.`;
  } else if (precision !== undefined && precision < 0.5) {
    caution = `The model is weak on ${leadType.toLowerCase()}: in testing, only ${Math.round(precision * 100)}% of the top five results were the right type. Expect looser matches.`;
  } else if (precision === undefined && lookDepartment?.trust === "low") {
    caution = `${lookDepartment.name} is a weak area for this model: it often confuses items that look alike. Expect looser matches.`;
  }

  // Band the headline on the middle of the top five, not the single best score,
  // and never let it sound more confident than the caution beneath it
  const topBands = topFive.map((r) => bandOf(r.similarity_score));
  const order: Band[] = ["Weak", "Moderate", "Strong"];
  const sorted = [...topBands].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const medianBand = sorted[Math.floor(sorted.length / 2)];
  const band: Band = caution ? "Weak" : medianBand;

  return {
    band,
    lookType: agreed ? leadType : null,
    lookDepartment,
    topTypes: [...typeCounts.keys()],
    tallies,
    caution,
  };
}

export type Sample = { id: number; label: string; file: string; note?: string };

/** Held-out photos (not in the search catalog) from the same Kaggle dataset. */
export const SAMPLES: Sample[] = [
  { id: 33822, label: "Sneaker", file: "/samples/33822.jpg" },
  { id: 16957, label: "Sunglasses", file: "/samples/16957.jpg" },
  { id: 30039, label: "Watch", file: "/samples/30039.jpg" },
  { id: 47957, label: "Handbag", file: "/samples/47957.jpg" },
  { id: 53759, label: "T-shirt", file: "/samples/53759.jpg", note: "weak area" },
  { id: 39716, label: "Dress", file: "/samples/39716.jpg", note: "weak area" },
];
