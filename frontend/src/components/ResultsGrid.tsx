"use client";

import type { Ref } from "react";

import ProductCard from "@/components/ProductCard";
import type { SearchResult } from "@/lib/api";

type Props = {
  results: SearchResult[];
  headingRef: Ref<HTMLHeadingElement>;
  onAnother: () => void;
  onMoreLikeThis: (product: SearchResult) => void;
  disabled: boolean;
  /** Present when there is an earlier result set to go back to */
  onBack?: () => void;
};

// Two generous columns at every size, ten results fill five even rows
export const RESULTS_GRID = "grid grid-cols-2 gap-3 sm:gap-6 lg:gap-8 xl:gap-12";

export default function ResultsGrid({ results, headingRef, onAnother, onMoreLikeThis, disabled, onBack }: Props) {
  const ranked = [...results].sort((a, b) => a.rank - b.rank);

  if (ranked.length === 0) {
    return (
      <section aria-labelledby="results-heading" className="flex flex-col items-start gap-3 rounded-[20px] bg-paper px-6 py-10 sm:px-10">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-[-0.015em]">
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

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 border-b border-rule-soft pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2
            id="results-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.5rem]"
          >
            {ranked.length} similar {ranked.length === 1 ? "product" : "products"}
          </h2>
          <p className="mt-2 text-base text-muted">The closest matches to your photo, best match first.</p>
        </div>
        {onBack && (
          <button type="button" onClick={onBack} className="link shrink-0 self-start text-sm text-accent underline hover:text-accent-deep sm:self-auto">
            Back to previous results
          </button>
        )}
      </header>

      <ol className={RESULTS_GRID}>
        {ranked.map((product, index) => (
          <li key={product.product_id}>
            <ProductCard product={product} onMoreLikeThis={onMoreLikeThis} disabled={disabled} index={index} />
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
        <p className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem]">Finding similar products…</p>
        <p className="mt-2 text-base text-muted">
          {isSlow ? "This is taking a little longer than usual. Hang on a moment." : "This usually takes a second."}
        </p>
      </header>
      <ol aria-hidden="true" className={RESULTS_GRID}>
        {Array.from({ length: 10 }, (_, index) => (
          <li key={index} className="rounded-[20px] bg-paper p-2.5 sm:p-3">
            <div className="aspect-square rounded-[10px] bg-plate motion-safe:animate-pulse" style={{ animationDelay: `${index * 60}ms` }} />
            <div className="space-y-2 px-1 pt-4 pb-2">
              <div className="h-3 w-5/6 rounded-full bg-track" />
              <div className="h-3 w-1/2 rounded-full bg-track" />
              <div className="mt-5 h-1 w-full rounded-sm bg-track" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
