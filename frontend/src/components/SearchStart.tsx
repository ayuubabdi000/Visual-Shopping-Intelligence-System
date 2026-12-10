"use client";

import { DEPARTMENTS, OVERALL_PRECISION, SAMPLES, type Sample } from "@/lib/insights";

type Props = {
  catalogSize: number | null;
  /** A photo is chosen and waiting for the search button */
  photoReady: boolean;
  disabledReason: string | null;
  onSample: (sample: Sample) => void;
};

/** The work area before a search: what this does, sample photos, and how far to trust it. */
export default function SearchStart({ catalogSize, photoReady, disabledReason, onSample }: Props) {
  const size = catalogSize ? catalogSize.toLocaleString("en-US") : "4,772";

  return (
    <div className="flex flex-col gap-12">
      <div className="max-w-[44rem]">
        <h2 className="text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-[2.75rem] xl:text-[3.25rem]">
          {photoReady ? "Your photo is ready to search" : `Search ${size} fashion products with a photo`}
        </h2>
        <p className="mt-4 max-w-[58ch] text-[1.0625rem] leading-relaxed text-muted">
          {photoReady ? (
            <>
              Press <span className="font-medium text-ink">Find similar products</span> and we&apos;ll return the ten
              catalog items that look most like it, each with its similarity score.
            </>
          ) : (
            "Show us a shoe, bag, watch or outfit you've seen. We return the ten catalog products that look most like it, ranked by visual similarity, and say how far to trust each match."
          )}
        </p>
      </div>

      <section aria-labelledby="samples-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 id="samples-heading" className="text-lg font-semibold tracking-[-0.01em]">
            No photo to hand? Try a sample
          </h3>
          <p className="text-sm text-muted">From the same dataset, but not in the search catalog. Searches right away.</p>
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
          {SAMPLES.map((sample) => (
            <li key={sample.id}>
              <button
                type="button"
                onClick={() => onSample(sample)}
                disabled={!!disabledReason}
                aria-label={`Search with the sample ${sample.label.toLowerCase()} photo${sample.note ? `, ${sample.note}` : ""}`}
                className="group flex w-full flex-col overflow-hidden rounded-[2px] border border-rule-soft bg-paper text-left transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-rule hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none motion-reduce:hover:translate-y-0"
              >
                <span className="block aspect-[3/4] w-full bg-plate">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small static sample */}
                  <img
                    src={sample.file}
                    alt=""
                    className="h-full w-full object-contain p-3 mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                  />
                </span>
                {/* Every tile reserves the note line, so the row ends level */}
                <span className="flex flex-col gap-0.5 border-t border-rule-soft px-2.5 py-2 text-[0.8125rem]">
                  <span className="font-semibold">{sample.label}</span>
                  <span className={`h-4 text-xs ${sample.note ? "text-caution-ink" : ""}`}>{sample.note ? "Weak area" : ""}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-heading" className="grid gap-x-12 gap-y-8 border-t border-rule pt-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div>
          <h3 id="how-heading" className="text-lg font-semibold tracking-[-0.01em]">
            How the search works
          </h3>
          <ol className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {[
              ["Your photo", "Resized and normalised exactly like every catalog image."],
              ["ResNet50 reads it", "A pretrained image model turns it into 2,048 numbers describing shape, colour and texture."],
              [`Compared with ${size} products`, "Cosine similarity measures how close those numbers are to each product's."],
              ["Top 10, banded", "Ranked by score and banded Strong, Moderate or Weak, with a warning in weak categories."],
            ].map(([title, body], index) => (
              <li key={title} className="grid grid-cols-[1.75rem_1fr] gap-2">
                <span className="tabular pt-px font-mono text-sm font-semibold text-indigo">{index + 1}</span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm text-pretty text-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="text-lg font-semibold tracking-[-0.01em]">How far to trust each category</h3>
          <dl className="mt-4 text-sm">
            {DEPARTMENTS.map((department) => (
              <div key={department.id} className="grid grid-cols-[8.5rem_1fr] gap-3 border-t border-rule-soft py-2 first:border-t-0 first:pt-0">
                <dt className="font-medium">{department.name}</dt>
                <dd className={department.trust === "low" ? "text-caution-ink" : "text-muted"}>{department.reliability}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="max-w-[75ch] text-sm text-muted xl:col-span-2">
          Tested on 200 photos outside the catalog: {Math.round(OVERALL_PRECISION * 100)}% of top-five results were the
          right product type, in about 0.1 seconds per search.
        </p>
      </section>
    </div>
  );
}
