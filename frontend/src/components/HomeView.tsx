"use client";

import type { Ref } from "react";

import { ArrowIcon, CameraIcon } from "@/components/icons";
import ProductCard from "@/components/ProductCard";
import { HowItWorksSteps, SamplePhotos } from "@/components/SearchStart";
import { imageUrl } from "@/lib/api";
import { matchesText, type StoreProduct } from "@/lib/demo-store";
import { CATEGORY_TILES, FEATURED } from "@/lib/featured";
import type { Sample } from "@/lib/insights";

export type FeaturedFilter = { kind: "category" | "text"; value: string };

type Props = {
  filter: FeaturedFilter | null;
  onClearFilter: () => void;
  onCategory: (category: string) => void;
  onPhotoSearch: () => void;
  onSample: (sample: Sample) => void;
  onOpenProduct: (product: StoreProduct) => void;
  onMoreLikeThis: (product: StoreProduct) => void;
  disabledReason: string | null;
  featuredRef: Ref<HTMLElement>;
  /** From the health check, when known */
  catalogSize?: number;
};

export const FEATURED_GRID = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4";

const HERO_IMAGES = [24218, 37430, 45262, 44944];

function filtered(filter: FeaturedFilter | null): StoreProduct[] {
  if (!filter) return FEATURED;
  if (filter.kind === "category") return FEATURED.filter((p) => p.category === filter.value);
  return FEATURED.filter((p) => matchesText(p, filter.value));
}

/** The store's home page: hero, categories, featured products and how visual search works. */
export default function HomeView({
  filter,
  onClearFilter,
  onCategory,
  onPhotoSearch,
  onSample,
  onOpenProduct,
  onMoreLikeThis,
  disabledReason,
  featuredRef,
  catalogSize,
}: Props) {
  const products = filtered(filter);
  const catalogText = catalogSize ? `all ${catalogSize.toLocaleString("en-US")} products` : "the whole catalog";

  const featuredTitle = !filter
    ? "Featured products"
    : filter.kind === "category"
      ? `Featured in ${filter.value}`
      : `Featured products matching “${filter.value}”`;

  return (
    <div className="mx-auto flex max-w-[1360px] flex-col gap-16 px-5 pt-8 md:px-10 md:pt-12">
      {/* Hero */}
      <section aria-labelledby="hero-heading" className="grid items-center gap-10 overflow-hidden rounded-[28px] bg-paper p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:p-14">
        <div>
          <p className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">Shop the match</p>
          <h1 id="hero-heading" className="mt-4 text-[2.5rem] leading-[1.05] font-bold tracking-[-0.03em] text-balance sm:text-[3.5rem]">
            Seen it? Snap it. Shop it.
          </h1>
          <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-muted sm:text-lg">
            Upload a photo of shoes, a bag, a watch or an outfit, and see the most similar products in our catalog. No
            need to know what it&apos;s called.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={onPhotoSearch} disabled={!!disabledReason} className="btn-primary h-14 sm:w-auto sm:px-8 sm:text-base">
              <CameraIcon />
              Search with a photo
            </button>
            <a href="#featured" className="btn-secondary h-14 sm:w-auto sm:px-8 sm:text-base">
              Browse featured
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">
            {disabledReason ?? "Choose a photo from your phone or computer, or try a sample below."}
          </p>
        </div>

        <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:gap-4">
          {HERO_IMAGES.map((id, index) => (
            <div key={id} className={`aspect-square overflow-hidden rounded-2xl bg-plate ${index % 2 === 1 ? "translate-y-6" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend */}
              <img src={imageUrl(`/api/products/${id}/image`)} alt="" className="h-full w-full object-contain p-6 mix-blend-multiply" />
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
          Shop by category
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {CATEGORY_TILES.map((tile) => {
            const active = filter?.kind === "category" && filter.value === tile.category;
            return (
              <li key={tile.category}>
                <button
                  type="button"
                  onClick={() => onCategory(tile.category)}
                  aria-pressed={active}
                  className={`group flex w-full items-center gap-4 rounded-2xl bg-paper p-3 text-left transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lift motion-reduce:hover:translate-y-0 ${active ? "ring-2 ring-accent" : ""}`}
                >
                  <span className="block h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-plate sm:h-20 sm:w-20">
                    {/* eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend */}
                    <img src={imageUrl(`/api/products/${tile.productId}/image`)} alt="" className="h-full w-full object-contain p-2 mix-blend-multiply" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{tile.category}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-sm text-accent">
                      Shop now <ArrowIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Featured products */}
      <section id="featured" ref={featuredRef} aria-labelledby="featured-heading" className="scroll-mt-40">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 id="featured-heading" className="text-2xl font-semibold tracking-[-0.02em] text-balance sm:text-[1.75rem]">
              {featuredTitle}
            </h2>
            <p className="mt-1.5 max-w-[70ch] text-sm text-muted">
              {filter
                ? `Text search and categories cover our ${FEATURED.length} featured products only. To search ${catalogText}, use a photo.`
                : "A few picks from our catalog. Open any product for details, or find more like it."}
            </p>
          </div>
          {filter && (
            <button type="button" onClick={onClearFilter} className="link shrink-0 self-start text-sm text-accent underline hover:text-accent-deep sm:self-auto">
              Show all featured
            </button>
          )}
        </div>

        {products.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-3 rounded-[20px] bg-paper px-6 py-10 sm:px-10">
            <p className="text-lg font-semibold">No featured products match “{filter?.value}”.</p>
            <p className="max-w-[60ch] text-muted">Try another word, or search with a photo to look through {catalogText}.</p>
            <button type="button" onClick={onPhotoSearch} disabled={!!disabledReason} className="btn-primary btn-inline mt-2">
              <CameraIcon className="h-[18px] w-[18px]" />
              Search with a photo
            </button>
          </div>
        ) : (
          <ul className={`mt-6 ${FEATURED_GRID}`}>
            {products.map((product, index) => (
              <li key={product.product_id}>
                <ProductCard
                  product={product}
                  onOpen={onOpenProduct}
                  onMoreLikeThis={onMoreLikeThis}
                  disabled={!!disabledReason}
                  index={index}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* How visual search works */}
      <section aria-labelledby="how-heading" className="flex flex-col gap-8 rounded-[28px] bg-panel p-6 sm:p-10">
        <div>
          <h2 id="how-heading" className="text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">
            How visual search works
          </h2>
          <p className="mt-1.5 text-muted">Seen something you love? Find it from a photo.</p>
        </div>
        <HowItWorksSteps />
        <SamplePhotos disabledReason={disabledReason} onSample={onSample} headingId="home-samples-heading" />
      </section>
    </div>
  );
}
