"use client";

import type { Ref } from "react";

import ErrorAlert from "@/components/ErrorAlert";
import ProductCard from "@/components/ProductCard";
import type { SearchResult } from "@/lib/api";
import type { Verdict } from "@/lib/insights";

type Props = {
  results: SearchResult[];
  verdict: Verdict | null;
  elapsedMs: number | null;
  catalogSize: number | null;
  headingRef: Ref<HTMLHeadingElement>;
  onAnother: () => void;
  onMoreLikeThis: (product: SearchResult) => void;
  disabled: boolean;
  /** Present when there is an earlier result set to go back to */
  onBack?: () => void;
};

// Ten results only divide evenly into 2 or 5 columns
export const RESULTS_GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5";

export default function ResultsGrid({
  results,
  verdict,
  elapsedMs,
  catalogSize,
  headingRef,
  onAnother,
  onMoreLikeThis,
  disabled,
  onBack,
}: Props) {
  const ranked = [...results].sort((a, b) => a.rank - b.rank);
  const size = (catalogSize ?? 4772).toLocaleString("en-US");
  const seconds = elapsedMs !== null ? (elapsedMs / 1000).toFixed(2) : null;

  if (ranked.length === 0 || !verdict) {
    return (
      <section aria-labelledby="results-heading" className="flex flex-col items-start gap-3 rounded-[2px] border border-rule bg-paper px-6 py-10 sm:px-10">
        <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-[-0.015em]">
          No matching products
        </h2>
        <p className="max-w-[60ch] text-muted">
          The catalog returned nothing for this photo. Try a photo where one item fills most of the frame, on a plain
          background.
        </p>
        <button type="button" onClick={onAnother} disabled={disabled} className="btn-primary btn-inline mt-3">
          Try another photo
        </button>
      </section>
    );
  }

  const landed = verdict.tallies.filter((t) => t.count > 0).sort((a, b) => b.count - a.count);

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
            {verdict.band === "Weak" ? "Loose matches" : `${verdict.band} match`}
            <span className="text-muted">: {verdict.lookType ?? "mixed product types"}</span>
          </h2>
          <p className="mt-1.5 text-[0.9375rem] text-muted">
            <span className="tabular font-medium text-ink">
              {ranked.length} products{seconds && <> in {seconds} s</>}
            </span>
            . ResNet50 compared your photo with {size} catalog products and ranked them by visual similarity.
          </p>
        </div>
        {onBack && (
          <button type="button" onClick={onBack} className="link shrink-0 self-start text-sm font-medium text-ink underline hover:text-indigo sm:self-auto">
            Back to previous results
          </button>
        )}
      </header>

      {verdict.caution && <ErrorAlert tone="notice" title="Trust these matches less" message={verdict.caution} />}

      <ol className={RESULTS_GRID}>
        {ranked.map((product, index) => (
          <li key={product.product_id}>
            <ProductCard
              product={product}
              onMoreLikeThis={onMoreLikeThis}
              disabled={disabled}
              reverseTop={verdict.band !== "Weak"}
              index={index}
            />
          </li>
        ))}
      </ol>

      <div className="grid gap-x-10 gap-y-4 border-t border-rule pt-5 text-sm text-muted md:grid-cols-2">
        <p>
          <span className="font-medium text-ink">Where they landed: </span>
          <span className="tabular">{landed.map((t) => `${t.department.name} ${t.count}`).join(" · ")}</span>
          {verdict.lookDepartment && (
            <>
              . {verdict.lookDepartment.name} in testing: {verdict.lookDepartment.reliability.charAt(0).toLowerCase() + verdict.lookDepartment.reliability.slice(1)}.
            </>
          )}
        </p>
        <details>
          <summary className="disclosure font-medium text-ink">What do Strong, Moderate and Weak mean?</summary>
          <p className="mt-2 max-w-[70ch]">
            Each number is the cosine similarity between your photo&apos;s image fingerprint and the product&apos;s, where
            1.00 means identical. Scores bunch up between 0.80 and 0.96, so we band them instead of showing a
            percentage: Strong from 0.90, Moderate from 0.82, Weak below that. The bands come from scores seen in
            testing, not a labelled test set, so read them as a guide. A strong score means the photos look alike, not
            that it is the same product.
          </p>
        </details>
      </div>
    </section>
  );
}

export function ResultsLoading({ isSlow }: { isSlow: boolean }) {
  return (
    <section aria-label="Searching" aria-busy="true" className="flex flex-col gap-5">
      <header className="border-b border-rule pb-5">
        <p className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2rem]">Matching your photo…</p>
        <p className="mt-1.5 text-[0.9375rem] text-muted">
          {isSlow
            ? "The server is warming up. The first search can take up to a minute."
            : "Comparing it with every product in the catalog."}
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
