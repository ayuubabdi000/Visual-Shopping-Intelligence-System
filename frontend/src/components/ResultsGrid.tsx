"use client";

import { useId, useState, type Ref } from "react";

import ProductCard from "@/components/ProductCard";
import type { SearchResult } from "@/lib/api";
import { demoPrice, type StoreProduct } from "@/lib/demo-store";

type Props = {
  results: SearchResult[];
  headingRef: Ref<HTMLHeadingElement>;
  /** The photo that was searched, shown next to the heading */
  queryPreview: string | null;
  onAnother: () => void;
  onOpenProduct: (product: StoreProduct) => void;
  onMoreLikeThis: (product: StoreProduct) => void;
  disabled: boolean;
  /** Present when there is an earlier result set to go back to */
  onBack?: () => void;
};

type Sort = "match" | "price-asc" | "price-desc";

// Two columns on phones, three from tablets up
export const RESULTS_GRID = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3";

/** Products that are not for sale go last when sorting by price. */
const priceOf = (result: SearchResult) => demoPrice(result) ?? Number.POSITIVE_INFINITY;

function sorted(results: SearchResult[], sort: Sort): SearchResult[] {
  const list = [...results];
  if (sort === "price-asc") return list.sort((a, b) => priceOf(a) - priceOf(b) || a.rank - b.rank);
  if (sort === "price-desc")
    return list.sort((a, b) => {
      const pa = demoPrice(a) ?? Number.NEGATIVE_INFINITY;
      const pb = demoPrice(b) ?? Number.NEGATIVE_INFINITY;
      return pb - pa || a.rank - b.rank;
    });
  return list.sort((a, b) => a.rank - b.rank);
}

export default function ResultsGrid({
  results,
  headingRef,
  queryPreview,
  onAnother,
  onOpenProduct,
  onMoreLikeThis,
  disabled,
  onBack,
}: Props) {
  const [sort, setSort] = useState<Sort>("match");
  const sortId = useId();

  if (results.length === 0) {
    return (
      <section aria-labelledby="results-heading" className="flex flex-col items-start gap-3 rounded-[20px] bg-paper px-6 py-10 sm:px-10">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="scroll-mt-40 text-2xl font-semibold tracking-[-0.015em]">
          No similar products found
        </h2>
        <p className="max-w-[60ch] text-muted">
          We couldn&apos;t find anything like this photo. Try a clear photo of a single item, ideally on a plain
          background.
        </p>
        <button type="button" onClick={onAnother} disabled={disabled} className="btn-primary btn-inline mt-3">
          Try another photo
        </button>
      </section>
    );
  }

  const list = sorted(results, sort);

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 border-b border-rule-soft pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {queryPreview && (
            <span className="hidden h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-plate ring-1 ring-rule-soft sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob or backend preview */}
              <img src={queryPreview} alt="Your photo" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
            </span>
          )}
          <div className="min-w-0">
            <h2
              id="results-heading"
              ref={headingRef}
              tabIndex={-1}
              className="scroll-mt-40 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]"
            >
              Results for your photo
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              <span className="tabular">{list.length}</span> {list.length === 1 ? "product" : "products"} ·{" "}
              {sort === "match" ? "best match first" : "sorted by demo price"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {onBack && (
            <button type="button" onClick={onBack} className="link text-sm text-accent underline hover:text-accent-deep">
              Back to previous results
            </button>
          )}
          <label htmlFor={sortId} className="flex items-center gap-2 text-sm text-muted">
            Sort by
            <select
              id={sortId}
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              className="h-10 rounded-lg border border-rule bg-paper px-3 text-sm text-ink"
            >
              <option value="match">Best match</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
        </div>
      </header>

      <ol className={RESULTS_GRID}>
        {list.map((result, index) => (
          <li key={result.product_id}>
            <ProductCard
              product={result}
              match={{ rank: result.rank, score: result.similarity_score }}
              onOpen={onOpenProduct}
              onMoreLikeThis={onMoreLikeThis}
              disabled={disabled}
              index={index}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ResultsLoading({ isSlow }: { isSlow: boolean }) {
  return (
    <section aria-label="Searching" aria-busy="true" className="flex flex-col gap-6">
      <header className="border-b border-rule-soft pb-5">
        <p className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.25rem]">Finding similar products…</p>
        <p className="mt-2 text-base text-muted">
          {isSlow ? "This is taking a little longer than usual. Hang on a moment." : "This usually takes a second."}
        </p>
      </header>
      <ol aria-hidden="true" className={RESULTS_GRID}>
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="rounded-[20px] bg-paper p-2.5 sm:p-3">
            <div className="aspect-square rounded-[10px] bg-plate motion-safe:animate-pulse" style={{ animationDelay: `${index * 60}ms` }} />
            <div className="space-y-2 px-1 pt-4 pb-2">
              <div className="h-3 w-5/6 rounded-full bg-track" />
              <div className="h-3 w-1/2 rounded-full bg-track" />
              <div className="mt-4 h-3 w-1/3 rounded-full bg-track" />
              <div className="mt-5 h-9 w-full rounded-lg bg-track" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
