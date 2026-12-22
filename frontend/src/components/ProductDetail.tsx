"use client";

import { useId, useState } from "react";

import { CloseIcon, HeartIcon, MinusIcon, PlusIcon } from "@/components/icons";
import Sheet from "@/components/Sheet";
import { MAX_QUANTITY, useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/api";
import { demoPrice, demoSizes, formatPrice, type StoreProduct } from "@/lib/demo-store";
import { bandOf, displayType, matchPercent } from "@/lib/insights";

type Props = {
  product: StoreProduct | null;
  onClose: () => void;
  onMoreLikeThis: (product: StoreProduct) => void;
  disabled?: boolean;
};

const TITLE_ID = "product-detail-title";

/** Product details in a modal panel: size, quantity, cart and wishlist. */
export default function ProductDetail({ product, onClose, onMoreLikeThis, disabled }: Props) {
  return (
    <Sheet open={product !== null} onClose={onClose} labelledBy={TITLE_ID} variant="center">
      {product && (
        // A new key per product resets the chosen size and quantity
        <DetailBody key={product.product_id} product={product} onClose={onClose} onMoreLikeThis={onMoreLikeThis} disabled={disabled} />
      )}
    </Sheet>
  );
}

function DetailBody({ product, onClose, onMoreLikeThis, disabled }: Props & { product: StoreProduct }) {
  const { addToCart, isWished, toggleWishlist } = useStore();
  const [size, setSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  const sizeHintId = useId();

  const price = demoPrice(product);
  const sizes = demoSizes(product);
  const wished = isWished(product.product_id);
  const score = "similarity_score" in product ? Number(product.similarity_score) : null;
  const missingSize = sizes.length > 0 && size === null;

  const facts = [
    ["Type", displayType(product)],
    ["Colour", product.colour],
    ["For", product.gender],
    ["Category", product.category],
  ].filter((fact): fact is [string, string] => !!fact[1]);

  function handleAdd() {
    if (price === null || missingSize) return;
    addToCart(product, size, quantity);
    onClose(); // so the confirmation is visible above the page
  }

  return (
    <div className="relative grid md:grid-cols-2">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close product details"
        className="absolute top-3 right-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-paper/90 text-espresso shadow-mount hover:text-accent"
      >
        <CloseIcon />
      </button>

      <div className="aspect-square bg-plate md:aspect-auto md:min-h-[460px]">
        {imageFailed ? (
          <p className="flex h-full items-center justify-center text-sm text-muted">Image unavailable</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend
          <img
            src={imageUrl(product.image_url)}
            alt={product.name}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain p-8 mix-blend-multiply"
          />
        )}
      </div>

      <div className="flex flex-col gap-5 p-6 sm:p-8">
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">{product.category}</p>
          <h2 id={TITLE_ID} className="mt-2 pr-10 text-xl leading-snug font-semibold tracking-[-0.01em] sm:text-2xl">
            {product.name}
          </h2>
          {score !== null && (
            <p className="mt-2 text-sm text-muted">
              {bandOf(score)} · <span className="tabular">{matchPercent(score)}%</span> match to your photo
            </p>
          )}
        </div>

        <p className="flex flex-wrap items-baseline gap-x-2">
          {price === null ? (
            <span className="text-lg font-semibold text-muted">Not for sale</span>
          ) : (
            <>
              <span className="tabular text-2xl font-semibold">{formatPrice(price)}</span>
              <span className="text-xs tracking-[0.04em] text-faint uppercase">Demo price</span>
            </>
          )}
        </p>

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          {facts.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-muted">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {price !== null && sizes.length > 0 && (
          <fieldset aria-describedby={sizeHintId}>
            <legend className="text-sm font-semibold">Size</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((option) => (
                <label key={option} className="cursor-pointer">
                  <input
                    type="radio"
                    name="size"
                    value={option}
                    checked={size === option}
                    onChange={() => setSize(option)}
                    className="peer sr-only"
                  />
                  <span className="tabular inline-grid h-10 min-w-11 place-items-center rounded-lg border border-rule px-3 text-sm transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:border-ink">
                    {option}
                  </span>
                </label>
              ))}
            </div>
            <p id={sizeHintId} className="mt-2 text-xs text-muted">
              {missingSize ? "Choose a size to add this to your cart." : `Size ${size} selected.`}
            </p>
          </fieldset>
        )}

        {price !== null && (
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">Quantity</span>
            <div className="flex items-center rounded-lg border border-rule">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="grid h-10 w-10 place-items-center disabled:text-faint"
              >
                <MinusIcon />
              </button>
              <output aria-live="polite" className="tabular w-8 text-center text-sm">
                {quantity}
              </output>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
                disabled={quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                className="grid h-10 w-10 place-items-center disabled:text-faint"
              >
                <PlusIcon />
              </button>
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2.5">
          {price !== null && (
            <button type="button" onClick={handleAdd} disabled={missingSize} className="btn-primary">
              Add to cart
            </button>
          )}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-pressed={wished}
              className="btn-secondary flex-1"
            >
              <HeartIcon filled={wished} className="h-[18px] w-[18px]" />
              {wished ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onMoreLikeThis(product);
              }}
              disabled={disabled}
              className="btn-secondary flex-1"
            >
              More like this
            </button>
          </div>
          <p className="text-xs text-muted">Demo store: prices and sizes are simulated, and nothing can be bought.</p>
        </div>
      </div>
    </div>
  );
}
