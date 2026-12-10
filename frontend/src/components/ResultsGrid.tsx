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

// Ten results only divide evenly into 2 or 5 columns
export const RESULTS_GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5";

export default function ResultsGrid({ results, headingRef, onAnother, onMoreLikeThis, disabled, onBack }: Props) {
  const ranked = [...results].sort((a, b) => a.rank - b.rank);

  if (ranked.length === 0) {
    return (
      <section aria-labelledby="results-heading" className="flex flex-col items-start gap-3 rounded-[2px] border border-rule bg-paper px-6 py-10 sm:px-10">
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
    <section aria-labelledby="results-heading" className="flex flex-col gap-5">
      <header className="flex flex-col gap-3 border-b border-rule pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2
            id="results-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2rem]"
          >
            {ranked.length} similar {ranked.length === 1 ? "product" : "products"}
          </h2>
          <p className="mt-1.5 text-[0.9375rem] text-muted">The closest matches to your photo, best match first.</p>
        </div>
        {onBack && (
          <button type="button" onClick={onBack} className="link shrink-0 self-start text-sm font-medium text-ink underline hover:text-indigo sm:self-auto">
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
    <section aria-label="Searching" aria-busy="true" className="flex flex-col gap-5">
      <header className="border-b border-rule pb-5">
        <p className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2rem]">Finding similar products…</p>
        <p className="mt-1.5 text-[0.9375rem] text-muted">
          {isSlow ? "This is taking a little longer than usual. Hang on a moment." : "This usually takes a second."}
        </p>
      </header>
      <ol aria-hidden="true" className={RESULTS_GRID}>
        {Array.from({ length: 10 }, (_, index) => (
          <li key={index} className="overflow-hidden rounded-[2px] border border-rule-soft bg-paper">
            <div className="aspect-[3/4] bg-plate motion-safe:animate-pulse" style={{ animationDelay: `${index * 60}ms` }} />
            <div className="space-y-2 border-t border-rule-soft px-3 pt-3 pb-3.5">
              <div className="h-3 w-5/6 rounded-full bg-rule-soft" />
              <div className="h-3 w-1/2 rounded-full bg-rule-soft" />
              <div className="mt-4 h-[3px] w-full rounded-full bg-rule-soft" />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
