"use client";

import { useId, type FormEvent } from "react";

import BrandMark from "@/components/BrandMark";
import HealthBadge from "@/components/HealthBadge";
import { BagIcon, CameraIcon, HeartIcon, SearchIcon } from "@/components/icons";
import { useStore } from "@/components/StoreProvider";
import { STORE_CATEGORIES, STORE_NAME } from "@/lib/demo-store";

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  onTextSearch: () => void;
  onPhotoSearch: () => void;
  photoDisabled: boolean;
  onHome: () => void;
  onCategory: (category: string) => void;
  activeCategory: string | null;
};

/** Store header with text and photo search, and the category menu. */
export default function StoreHeader({
  query,
  onQueryChange,
  onTextSearch,
  onPhotoSearch,
  photoDisabled,
  onHome,
  onCategory,
  activeCategory,
}: Props) {
  const { cartCount, wishlist, openCart, openWishlist } = useStore();
  const inputId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onTextSearch();
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-rule bg-ground/95 backdrop-blur supports-[backdrop-filter]:bg-ground/85">
        <div className="mx-auto grid max-w-[1360px] grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-5 py-3 md:grid-cols-[auto_minmax(0,1fr)_auto] md:px-10 md:py-4">
          <button type="button" onClick={onHome} className="flex items-center gap-2.5 text-left" aria-label={`${STORE_NAME}, home`}>
            <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <span className="leading-none">
              <span className="block text-lg font-bold tracking-[-0.02em] text-ink sm:text-xl">{STORE_NAME}</span>
              <span className="mt-1 block text-[0.6875rem] font-medium tracking-[0.08em] text-muted uppercase">Demo · Visual search</span>
            </span>
          </button>

          <form role="search" onSubmit={handleSubmit} className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto md:px-4">
            <label htmlFor={inputId} className="sr-only">
              Search featured products
            </label>
            <div className="flex h-11 items-center rounded-full border border-rule bg-paper pl-4 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
              <SearchIcon className="h-[18px] w-[18px] shrink-0 text-muted" />
              <input
                id={inputId}
                type="search"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Search featured products"
                enterKeyHint="search"
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-sm text-ink placeholder:text-faint focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={onPhotoSearch}
                disabled={photoDisabled}
                aria-label="Search with a photo"
                title="Search with a photo"
                className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-accent transition-colors hover:bg-accent-tint disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent"
              >
                <CameraIcon />
              </button>
            </div>
          </form>

          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <HealthBadge />
            <button
              type="button"
              onClick={openWishlist}
              aria-label={`Wishlist, ${wishlist.length} ${wishlist.length === 1 ? "item" : "items"}`}
              className="relative grid h-11 w-11 place-items-center rounded-full text-espresso hover:bg-panel hover:text-accent"
            >
              <HeartIcon />
              {wishlist.length > 0 && <CountBadge count={wishlist.length} />}
            </button>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
              className="relative grid h-11 w-11 place-items-center rounded-full text-espresso hover:bg-panel hover:text-accent"
            >
              <BagIcon />
              {cartCount > 0 && <CountBadge count={cartCount} />}
            </button>
          </div>
        </div>

        <nav aria-label="Categories" className="border-t border-rule-soft">
          <ul className="mx-auto flex max-w-[1360px] gap-1 overflow-x-auto px-3 py-1.5 text-sm md:px-8">
            {STORE_CATEGORIES.map((category) => (
              <li key={category} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onCategory(category)}
                  aria-pressed={activeCategory === category}
                  className={`rounded-full px-3 py-2 transition-colors hover:text-accent ${
                    activeCategory === category ? "bg-accent-tint font-semibold text-accent" : "text-espresso"
                  }`}
                >
                  {category}
                </button>
              </li>
            ))}
            <li className="ml-auto shrink-0">
              <button
                type="button"
                onClick={onPhotoSearch}
                disabled={photoDisabled}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold text-accent hover:text-accent-deep disabled:cursor-not-allowed disabled:text-faint"
              >
                <CameraIcon className="h-4 w-4" />
                Visual search
              </button>
            </li>
          </ul>
        </nav>
      </header>
    </>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span
      aria-hidden="true"
      className="tabular absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.6875rem] font-semibold text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
