"use client";

import { SAMPLES, type Sample } from "@/lib/insights";

export const STEPS = [
  {
    title: "Add a photo",
    body: "Upload or take a picture of shoes, a bag, a watch or an outfit you like.",
    icon: (
      <>
        <rect x="4" y="6" width="16" height="13" rx="2" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m4 16 4.5-4.5a1.5 1.5 0 0 1 2.1 0L15 16m-2-2 1.5-1.5a1.5 1.5 0 0 1 2.1 0L20 15" />
      </>
    ),
  },
  {
    title: "We look for look-alikes",
    body: "We compare its shape, colour and pattern with every product in our catalog.",
    icon: (
      <>
        <circle cx="11" cy="11" r="6" />
        <path strokeLinecap="round" d="m15.5 15.5 4 4" />
      </>
    ),
  },
  {
    title: "Browse your matches",
    body: "See the 10 closest products, best match first, and keep exploring with More like this.",
    icon: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="1" />
        <rect x="13" y="4" width="7" height="7" rx="1" />
        <rect x="4" y="13" width="7" height="7" rx="1" />
        <rect x="13" y="13" width="7" height="7" rx="1" />
      </>
    ),
  },
];

/** The three steps of a visual search. */
export function HowItWorksSteps() {
  return (
    <ol className="grid gap-x-10 gap-y-6 sm:grid-cols-3">
      {STEPS.map((step) => (
        <li key={step.title} className="flex flex-col gap-3">
          <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-accent">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6}>
              {step.icon}
            </svg>
          </span>
          <div>
            <p className="font-semibold">{step.title}</p>
            <p className="mt-1 max-w-[36ch] text-sm text-pretty text-muted">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

type SampleProps = {
  disabledReason: string | null;
  onSample: (sample: Sample) => void;
  headingId: string;
};

/** Example photos that start a search with one tap. */
export function SamplePhotos({ disabledReason, onSample, headingId }: SampleProps) {
  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={headingId} className="text-lg font-semibold tracking-[-0.01em]">
          No photo? Try one of these
        </h3>
        <p className="text-sm text-muted">Tap a photo to see its matches.</p>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
        {SAMPLES.map((sample) => (
          <li key={sample.id}>
            <button
              type="button"
              onClick={() => onSample(sample)}
              disabled={!!disabledReason}
              aria-label={`Find products like this ${sample.label.toLowerCase()}`}
              className="group flex w-full flex-col rounded-2xl bg-paper p-2 text-left transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lift disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none motion-reduce:hover:translate-y-0"
            >
              <span className="block aspect-square w-full overflow-hidden rounded-[10px] bg-plate">
                {/* eslint-disable-next-line @next/next/no-img-element -- small static sample */}
                <img
                  src={sample.file}
                  alt=""
                  className="h-full w-full object-contain p-3 mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
                />
              </span>
              <span className="px-1 pt-2 pb-0.5 text-xs font-bold tracking-[0.02em] uppercase">{sample.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Props = {
  /** A photo is chosen and waiting for the search button */
  photoReady: boolean;
  disabledReason: string | null;
  onSample: (sample: Sample) => void;
};

/** The search area before results: what to do next, plus sample photos. */
export default function SearchStart({ photoReady, disabledReason, onSample }: Props) {
  return (
    <div className="flex flex-col gap-10">
      <div className="max-w-[44rem]">
        <h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">
          {photoReady ? "Looks good. Ready when you are." : "Seen something you love? Find it from a photo."}
        </h2>
        <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-muted">
          {photoReady ? (
            <>
              Press <span className="font-medium text-ink">Find similar products</span> to see the 10 closest matches
              from our catalog.
            </>
          ) : (
            `Upload a photo of a fashion item and we'll show you the 10 most similar products from our catalog. No need to know what it's called.`
          )}
        </p>
      </div>
      <SamplePhotos disabledReason={disabledReason} onSample={onSample} headingId="search-samples-heading" />
    </div>
  );
}
