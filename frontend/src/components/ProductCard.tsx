"use client";

import { useState } from "react";

import { imageUrl, type SearchResult } from "@/lib/api";
import { bandOf, barFill, catalogLabelNote, displayType } from "@/lib/insights";

type Props = {
  product: SearchResult;
  onMoreLikeThis: (product: SearchResult) => void;
  disabled?: boolean;
  /** Reverse the No. 01 stamp only when the overall verdict isn't weak */
  reverseTop?: boolean;
  /** Position in the grid, for the settle-in stagger */
  index?: number;
};

const BAR: Record<ReturnType<typeof bandOf>, string> = {
  Strong: "bg-band-strong",
  Moderate: "bg-band-moderate",
  Weak: "bg-band-weak",
};

// A mount: the same furniture in the same cells on every card, all at one text size.
// Rank is carried by the stamped number (reversed on the top match) and weight, never by size.
export default function ProductCard({ product, onMoreLikeThis, disabled, reverseTop = true, index = 0 }: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  const band = bandOf(product.similarity_score);
  const isTop = product.rank === 1 && reverseTop;
  const score = product.similarity_score.toFixed(2);
  const labelNote = catalogLabelNote(product);
  // Product facts first, so truncation drops the catalog note rather than colour and gender
  const details = [displayType(product), product.colour, product.gender].filter((d): d is string => !!d);

  return (
    <article
      aria-label={`Rank ${product.rank}: ${product.name}`}
      style={{ animationDelay: `${index * 35}ms` }}
      className="mount-in group flex h-full flex-col overflow-hidden rounded-[2px] border border-rule-soft bg-paper text-[0.8125rem] leading-snug transition-[box-shadow,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-rule hover:shadow-lift motion-reduce:hover:translate-y-0"
    >
      {/* Same 3:4 frame and ground as the query, so the comparison is registered */}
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
        <span
          className={`tabular absolute top-2.5 left-2.5 rounded-[2px] px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold tracking-[0.04em] ${
            isTop ? "bg-ink text-white" : "bg-paper/90 text-ink ring-1 ring-rule-soft"
          }`}
        >
          No. {String(product.rank).padStart(2, "0")}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-rule-soft px-3 pt-2.5 pb-3">
        <h3 className="line-clamp-2 min-h-[2.75em] font-semibold text-ink" title={product.name}>
          {product.name}
        </h3>
        <p className="line-clamp-2 min-h-[2.75em] text-muted" title={[...details, labelNote].filter(Boolean).join(", ")}>
          {details.join(" · ")}
        </p>

        <div className="mt-auto pt-1.5">
          <div className="flex items-baseline justify-between">
            <span className={band === "Weak" ? "text-muted" : "font-semibold text-ink"}>{band}</span>
            <span className="tabular font-semibold" title="Cosine similarity (1.00 = identical)">
              {score}
            </span>
          </div>
          <div
            className="mt-1.5 h-[3px] rounded-full bg-rule-soft"
            role="meter"
            aria-label="Visual similarity"
            aria-valuemin={0.7}
            aria-valuemax={1}
            aria-valuenow={Number(score)}
            aria-valuetext={`${band} visual similarity, ${score}`}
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
