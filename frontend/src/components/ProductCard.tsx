"use client";

import { useState } from "react";

import { HeartIcon } from "@/components/icons";
import { useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/api";
import { demoPrice, demoSizes, formatPrice, type StoreProduct } from "@/lib/demo-store";
import { bandOf, barFill, displayType, matchPercent } from "@/lib/insights";

type Props = {
  product: StoreProduct;
  /** Present for visual search results: rank and raw similarity score */
  match?: { rank: number; score: number };
  onOpen: (product: StoreProduct) => void;
  onMoreLikeThis: (product: StoreProduct) => void;
  /** Search actions are disabled while the server is down */
  disabled?: boolean;
  /** Position in the grid, for the settle-in stagger */
  index?: number;
};

const BAR: Record<ReturnType<typeof bandOf>, string> = {
  "Great match": "bg-band-strong",
  "Good match": "bg-band-strong",
  "Fair match": "bg-band-weak",
};

/** A store product card. Search results also show how closely they match the photo. */
export default function ProductCard({ product, match, onOpen, onMoreLikeThis, disabled, index = 0 }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const { addToCart, isWished, toggleWishlist } = useStore();

  const price = demoPrice(product);
  const needsSize = demoSizes(product).length > 0;
  const wished = isWished(product.product_id);
  const details = [displayType(product), product.colour, product.gender].filter((d): d is string => !!d);

  const band = match ? bandOf(match.score) : null;
  const percent = match ? matchPercent(match.score) : null;
  const isBest = match?.rank === 1;

  const label = match
    ? `${isBest ? "Best match" : `Match ${match.rank}`}: ${product.name}, ${percent}% match`
    : product.name;

  return (
    <article
      aria-label={label}
      style={{ animationDelay: `${index * 35}ms` }}
      className="mount-in group relative flex h-full flex-col rounded-[20px] bg-paper p-2.5 transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0 sm:p-3"
    >
      <div className="relative">
        {/* Mouse shortcut to the details; keyboard and screen readers use the name button below */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => onOpen(product)}
          className="block aspect-square w-full overflow-hidden rounded-[10px] bg-plate"
        >
          {imageFailed ? (
            <span className="flex h-full items-center justify-center px-3 text-center text-[0.8125rem] text-muted">
              Image unavailable
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend
            <img
              src={imageUrl(product.image_url)}
              alt=""
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
            />
          )}
        </button>
        {isBest && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-espresso px-2.5 py-1 text-xs font-semibold text-white">
            Best match
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={wished}
          aria-label={`Save ${product.name} to wishlist`}
          className={`absolute top-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-paper/90 shadow-mount transition-colors hover:text-accent ${wished ? "text-accent" : "text-espresso"}`}
        >
          <HeartIcon filled={wished} className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1">
        <h3 className="mt-3 mb-1 text-[0.8125rem] leading-[1.3] font-bold tracking-[0.02em] text-ink uppercase sm:text-[0.9375rem]">
          <button
            type="button"
            onClick={() => onOpen(product)}
            title={product.name}
            className="line-clamp-2 min-h-[2.6em] text-left hover:text-accent hover:underline"
          >
            {product.name}
          </button>
        </h3>
        <p className="line-clamp-1 text-xs text-muted sm:text-[0.8125rem]">{details.join(" · ")}</p>

        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          {price === null ? (
            <span className="text-sm font-semibold text-muted">Not for sale</span>
          ) : (
            <>
              <span className="tabular text-base font-semibold text-ink">{formatPrice(price)}</span>
              <span className="text-[0.6875rem] tracking-[0.04em] text-faint uppercase">Demo price</span>
            </>
          )}
        </p>

        {match && band && percent !== null && (
          <div className="mt-3">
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
              <div className={`h-full rounded-sm ${BAR[band]}`} style={{ width: `${barFill(match.score) * 100}%` }} />
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-4">
          {price !== null && (
            <button
              type="button"
              onClick={() => (needsSize ? onOpen(product) : addToCart(product, null, 1))}
              className="btn-small"
            >
              {needsSize ? "Choose size" : "Add to cart"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onMoreLikeThis(product)}
            disabled={disabled}
            className="inline-flex items-center gap-1 self-start py-1 text-[0.8125rem] font-medium text-accent hover:text-accent-deep hover:underline disabled:cursor-not-allowed disabled:text-faint disabled:no-underline sm:text-sm"
          >
            More like this
            <span aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5">→</span>
          </button>
        </div>
      </div>
    </article>
  );
}
