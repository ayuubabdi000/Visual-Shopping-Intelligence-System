"use client";

import { useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";

import { formatBytes, MAX_UPLOAD_MB } from "@/lib/validation";

export type PhotoPhase = "empty" | "ready" | "searching" | "matched" | "nomatch" | "rejected";

type Props = {
  phase: PhotoPhase;
  file: File | null;
  /** Name of a sample or result still loading, shown before its file arrives */
  pendingName: string | null;
  previewUrl: string | null;
  /** A rejected file: shown in the panel, next to where the photo was chosen */
  fileError: { title: string; message: string } | null;
  /** When set, choosing and searching are disabled and this reason is shown */
  disabledReason: string | null;
  onPick: () => void;
  onFiles: (files: FileList | null) => void;
  onSearch: () => void;
  onCancel: () => void;
  onClear: () => void;
};

const STAMP: Record<Exclude<PhotoPhase, "empty">, { label: string; className: string }> = {
  ready: { label: "Ready", className: "bg-indigo text-white" },
  searching: { label: "Matching", className: "bg-indigo text-white" },
  matched: { label: "Matched", className: "bg-ink text-white" },
  nomatch: { label: "No match", className: "bg-paper text-ink ring-1 ring-rule" },
  rejected: { label: "Not readable", className: "bg-alert text-white" },
};

function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin ${className}`}
    />
  );
}

/** The query photo, with a quiet note if it can't be drawn. */
function Preview({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <p className="px-6 text-center text-sm text-muted">No preview for this file.</p>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- local blob or sample preview
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain p-5 mix-blend-multiply"
    />
  );
}

/**
 * The cutting slot: the one place a photo is chosen, dropped, previewed and searched.
 * Choosing a file shows it here first; the search runs when the visitor presses the button.
 */
export default function ImageUploader({
  phase,
  file,
  pendingName,
  previewUrl,
  fileError,
  disabledReason,
  onPick,
  onFiles,
  onSearch,
  onCancel,
  onClear,
}: Props) {
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const hintId = useId();
  const errorId = useId();

  const disabled = !!disabledReason;
  const busy = phase === "searching";
  const hasPhoto = phase !== "empty" && previewUrl !== null;
  const name = file?.name ?? pendingName;
  const canDrop = !disabled && !busy;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (canDrop) onPick();
    }
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!canDrop) return;
    dragDepth.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    // Counting enter/leave stops the highlight flickering over child elements
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    if (canDrop) onFiles(event.dataTransfer.files);
  }

  const frameTone = isDragging
    ? "border-indigo bg-indigo-tint"
    : fileError && !hasPhoto
      ? "border-alert/60 bg-alert-tint"
      : hasPhoto
        ? "border-rule-soft bg-plate"
        : "border-rule bg-plate hover:border-indigo/60 hover:bg-[#f1f2f6]";

  return (
    <section aria-labelledby="photo-heading" className="rounded-[2px] border border-rule bg-paper p-4 shadow-mount sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="photo-heading" className="text-base font-semibold">
          Your photo
        </h2>
        <p className="font-mono text-[0.6875rem] font-medium tracking-[0.06em] text-faint uppercase">JPG · JPEG · PNG</p>
      </div>

      {/* From tablet up to the two-column page, the frame sits beside its details so it never blows up */}
      <div className="md:mt-3 md:grid md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:items-start md:gap-6 xl:mt-0 xl:block">
      {/* The frame is the drop target in every state, so a new photo can be dropped over the old one */}
      <div
        role="button"
        tabIndex={canDrop ? 0 : -1}
        aria-label={hasPhoto ? `Replace photo ${name ?? ""}`.trim() : "Choose or drop a product photo"}
        aria-describedby={`${hintId}${fileError ? ` ${errorId}` : ""}`}
        aria-disabled={!canDrop}
        onClick={() => canDrop && onPick()}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          "group relative mt-3 grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-[2px] border md:mt-0 md:aspect-[3/4] xl:mt-3",
          // Only the empty drop zone animates its tone, so a new photo always lands on clean plate
          hasPhoto ? "" : "transition-colors duration-200",
          hasPhoto ? "border-solid" : "border-dashed",
          frameTone,
          canDrop ? "cursor-pointer" : "cursor-default",
          disabled && !hasPhoto ? "opacity-60" : "",
        ].join(" ")}
      >
        {hasPhoto && previewUrl ? (
          <>
            <Preview key={previewUrl} src={previewUrl} alt={`Your photo: ${name ?? ""}`} />
            <span
              key={phase}
              className={`stamp-in absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-[2px] px-2 py-1 font-mono text-[0.6875rem] font-semibold tracking-[0.08em] uppercase ${STAMP[phase as Exclude<PhotoPhase, "empty">].className}`}
            >
              {busy && <Spinner className="h-2.5 w-2.5" />}
              {STAMP[phase as Exclude<PhotoPhase, "empty">].label}
            </span>
            {isDragging && (
              <span className="absolute inset-0 grid place-items-center bg-indigo-tint/90 text-sm font-semibold text-indigo">
                Drop to use this photo instead
              </span>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 text-center">
            {fileError && !isDragging && (
              <span className="stamp-in absolute top-3 left-3 rounded-[2px] bg-alert px-2 py-1 font-mono text-[0.6875rem] font-semibold tracking-[0.08em] text-white uppercase">
                Not searchable
              </span>
            )}
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className={`h-10 w-10 transition-colors ${isDragging ? "text-indigo" : "text-muted group-hover:text-indigo"}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <rect x="5" y="7" width="22" height="18" rx="2" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 21 6.5-6.5a2 2 0 0 1 2.8 0L21 21m-2.5-2.5 2-2a2 2 0 0 1 2.8 0L27 20" />
              <circle cx="20.5" cy="12.5" r="1.75" />
            </svg>
            <p className="text-[0.9375rem] font-semibold text-ink">
              {isDragging ? (
                "Drop to use this photo"
              ) : (
                <>
                  <span className="pointer-coarse:hidden">Drag a product photo here</span>
                  <span className="hidden pointer-coarse:inline">Take or choose a product photo</span>
                </>
              )}
            </p>
            <p className="text-sm text-muted">
              <span className="pointer-coarse:hidden">
                or <span className="link font-semibold text-indigo underline">browse your files</span>
              </span>
              <span className="hidden pointer-coarse:inline">Tap to open your camera or photos</span>
            </p>
          </div>
        )}
      </div>

      <div className="md:flex md:min-h-full md:flex-col xl:block">
      {/* File facts and the two quiet actions, only once there is a photo */}
      {hasPhoto && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm md:mt-0 xl:mt-3">
          <p className="min-w-0 truncate font-medium" title={name ?? undefined}>
            {name}
          </p>
          <p className="tabular shrink-0 font-mono text-xs text-muted">{file ? formatBytes(file.size) : "Loading…"}</p>
        </div>
      )}
      {hasPhoto && (
        <div className="mt-2 flex gap-5 text-sm font-medium">
          <button
            type="button"
            onClick={onPick}
            disabled={busy || disabled}
            className="inline-flex items-center gap-1.5 text-ink hover:text-indigo disabled:cursor-not-allowed disabled:text-faint"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.5 7.5A6 6 0 0 0 4.6 6M4.5 12.5A6 6 0 0 0 15.4 14M15.5 3.5v4h-4M4.5 16.5v-4h4" />
            </svg>
            Replace
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={busy}
            className="inline-flex items-center gap-1.5 text-ink hover:text-alert disabled:cursor-not-allowed disabled:text-faint"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" d="m5.5 5.5 9 9m0-9-9 9" />
            </svg>
            Remove
          </button>
        </div>
      )}

      {fileError && (
        <div id={errorId} role="alert" className="mt-4 flex gap-2.5 rounded-[2px] border border-alert/40 bg-alert-tint px-3.5 py-3 text-sm text-alert-ink">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <circle cx="10" cy="10" r="7.25" />
            <path strokeLinecap="round" d="M10 6.5v4.25M10 13.5v.01" />
          </svg>
          <div className="min-w-0">
            <p className="font-semibold">{fileError.title}</p>
            <p className="mt-0.5 break-words">{fileError.message}</p>
          </div>
        </div>
      )}

      <div className={`mt-4 flex flex-col gap-2 ${hasPhoto || fileError ? "" : "md:mt-0 xl:mt-4"}`}>
        {phase === "empty" && (
          <button type="button" onClick={onPick} disabled={disabled} className="btn-primary">
            Choose a photo
          </button>
        )}
        {phase === "ready" && (
          <button type="button" onClick={onSearch} disabled={disabled || file === null} className="btn-primary">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75}>
              <circle cx="8.75" cy="8.75" r="5.25" />
              <path strokeLinecap="round" d="m12.75 12.75 3.75 3.75" />
            </svg>
            Find similar products
          </button>
        )}
        {phase === "searching" && (
          <>
            <button type="button" disabled aria-busy="true" className="btn-primary disabled:bg-indigo disabled:cursor-progress">
              <Spinner />
              Searching the catalog…
            </button>
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
          </>
        )}
        {phase === "matched" && (
          <button type="button" onClick={onPick} disabled={disabled} className="btn-secondary">
            Search with another photo
          </button>
        )}
        {(phase === "nomatch" || phase === "rejected") && (
          <button type="button" onClick={onPick} disabled={disabled} className="btn-primary">
            Choose another photo
          </button>
        )}
      </div>

      <p id={hintId} className="mt-3 text-[0.8125rem] leading-snug text-muted">
        {disabledReason ??
          (phase === "ready"
            ? "Check the photo, then search. The item should fill most of the frame."
            : `Up to ${MAX_UPLOAD_MB} MB. Your photo is used for this search only and isn't stored.`)}
      </p>
      </div>
      </div>
    </section>
  );
}
