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
  "Good match": "bg-band-strong",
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
      className="mount-in group relative flex h-full flex-col rounded-[20px] bg-paper p-2.5 transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0 sm:p-3"
    >
      <div className="relative aspect-square overflow-hidden rounded-[10px] bg-plate">
        {imageFailed ? (
          <div className="flex h-full items-center justify-center px-3 text-center text-[0.8125rem] text-muted">Image unavailable</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend
          <img
            src={imageUrl(product.image_url)}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />
        )}
        {isBest && (
          <span className="absolute top-2 left-2 rounded-md bg-espresso px-2.5 py-1 text-xs font-semibold text-white">
            Best match
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1">
        <h3
          className="mt-3 mb-1.5 line-clamp-2 min-h-[2.6em] text-[0.8125rem] leading-[1.3] font-bold tracking-[0.02em] text-ink uppercase sm:text-[0.9375rem]"
          title={product.name}
        >
          {product.name}
        </h3>
        <p className="line-clamp-2 text-xs text-muted sm:text-[0.8125rem]">{details.join(" · ")}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 text-xs sm:text-[0.8125rem]">
            <span className={band === "Fair match" ? "text-muted" : "text-ink"}>{band}</span>
            <span className="tabular shrink-0 text-ink">{percent}%</span>
          </div>
          <div
            className="mt-1.5 h-1 rounded-sm bg-track"
            role="meter"
            aria-label="How similar this product looks"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${band}, ${percent}% match`}
          >
            <div className={`h-full rounded-sm ${BAR[band]}`} style={{ width: `${barFill(product.similarity_score) * 100}%` }} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onMoreLikeThis(product)}
          disabled={disabled}
          className="mt-3.5 mb-1 inline-flex items-center gap-1 self-start text-[0.8125rem] font-medium text-accent hover:text-accent-deep hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:no-underline sm:text-sm"
        >
          More like this
          <span aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5">→</span>
        </button>
      </div>
    </article>
  );
}
