"use client";

import { useState } from "react";

import { imageUrl, type SearchResult } from "@/lib/api";
import { bandOf, barFill, displayType, matchPercent } from "@/lib/insights";

type Props = {
  product: SearchResult;
  onMoreLikeThis: (product: SearchResult) => void;
  disabled?: boolean;
  /** Position in the grid, for the settle-in stagger */
  index?: number;
};

const BAR: Record<ReturnType<typeof bandOf>, string> = {
  "Great match": "bg-band-strong",
  "Good match": "bg-band-moderate",
  "Fair match": "bg-band-weak",
};

// The same furniture in the same place on every card, all at one text size.
export default function ProductCard({ product, onMoreLikeThis, disabled, index = 0 }: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  const band = bandOf(product.similarity_score);
  const percent = matchPercent(product.similarity_score);
  const isBest = product.rank === 1;
  const details = [displayType(product), product.colour, product.gender].filter((d): d is string => !!d);

  return (
    <article
      aria-label={`${isBest ? "Best match" : `Match ${product.rank}`}: ${product.name}, ${percent}% match`}
      style={{ animationDelay: `${index * 35}ms` }}
      className="mount-in group flex h-full flex-col overflow-hidden rounded-[2px] border border-rule-soft bg-paper text-[0.8125rem] leading-snug transition-[box-shadow,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-rule hover:shadow-lift motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-plate">
        {imageFailed ? (
          <div className="flex h-full items-center justify-center px-3 text-center text-muted">Image unavailable</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend
          <img
            src={imageUrl(product.image_url)}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />
        )}
        {isBest && (
          <span className="absolute top-2.5 left-2.5 rounded-[2px] bg-ink px-2 py-0.5 text-xs font-semibold text-white">
            Best match
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-rule-soft px-3 pt-2.5 pb-3">
        <h3 className="line-clamp-2 min-h-[2.75em] font-semibold text-ink" title={product.name}>
          {product.name}
        </h3>
        <p className="line-clamp-2 min-h-[2.75em] text-muted">{details.join(" · ")}</p>

        <div className="mt-auto pt-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className={band === "Fair match" ? "text-muted" : "font-semibold text-ink"}>{band}</span>
            <span className="tabular shrink-0 font-semibold">{percent}%</span>
          </div>
          <div
            className="mt-1.5 h-[3px] rounded-full bg-rule-soft"
            role="meter"
            aria-label="How similar this product looks"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${band}, ${percent}% match`}
          >
            <div className={`h-full rounded-full ${BAR[band]}`} style={{ width: `${barFill(product.similarity_score) * 100}%` }} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onMoreLikeThis(product)}
          disabled={disabled}
          className="mt-1.5 inline-flex items-center gap-1 self-start py-1 font-semibold text-indigo hover:text-indigo-deep hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:no-underline"
        >
          More like this
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
          </svg>
        </button>
      </div>
    </article>
  );
}
