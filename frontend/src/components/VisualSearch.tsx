"use client";

import { useEffect, useRef, useState } from "react";

import ErrorAlert from "@/components/ErrorAlert";
import HealthBadge from "@/components/HealthBadge";
import { useHealth } from "@/components/HealthProvider";
import ImageUploader, { type PhotoPhase } from "@/components/ImageUploader";
import ResultsGrid, { ResultsLoading } from "@/components/ResultsGrid";
import SearchStart from "@/components/SearchStart";
import { fetchImageAsFile, imageUrl, searchByImage, type SearchResult } from "@/lib/api";
import { TimeoutError, invalidFileError, toUiError, type UiError } from "@/lib/errors";
import { buildVerdict, type Sample } from "@/lib/insights";
import { ACCEPT_ATTRIBUTE, validateImageFile } from "@/lib/validation";

/** idle: nothing chosen · ready: a photo waits for the search button · loading · success · error */
type Status = "idle" | "ready" | "loading" | "success" | "error" | "rejected";

const SEARCH_TIMEOUT_MS = 60_000;
const SLOW_AFTER_MS = 3_000;
const TOP_K = 10;

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export default function VisualSearch() {
  const { health, checking, refresh } = useHealth();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  /** Name of a sample or result being loaded, shown before its file arrives */
  const [pendingName, setPendingName] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  /** A search or server problem, shown in the work area */
  const [error, setError] = useState<UiError | null>(null);
  /** A problem with the chosen file itself, shown in the photo panel */
  const [fileError, setFileError] = useState<UiError | null>(null);
  const [isSlow, setIsSlow] = useState(false);
  const [searchCount, setSearchCount] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const previewRef = useRef<string | null>(null);
  const searchRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The current and previous successful searches, so Cancel and "Back" never lose work
  type Snapshot = { file: File; results: SearchResult[]; elapsedMs: number };
  const lastRef = useRef<Snapshot | null>(null);
  const prevRef = useRef<Snapshot | null>(null);
  const [hasPrevious, setHasPrevious] = useState(false);

  function restore(snapshot: Snapshot) {
    cancelSearch();
    setPreview(snapshot.file);
    setResults(snapshot.results);
    setElapsedMs(snapshot.elapsedMs);
    setError(null);
    setFileError(null);
    setStatus("success");
    setSearchCount((count) => count + 1);
  }

  function handleBack() {
    const previous = prevRef.current;
    if (!previous) return;
    prevRef.current = null;
    lastRef.current = previous;
    setHasPrevious(false);
    restore(previous);
  }

  // On unmount: cancel any running search and free the preview URL
  useEffect(
    () => () => {
      searchRef.current?.abort();
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  // When results land, move focus to them; on stacked layouts, also bring them into view
  useEffect(() => {
    if (status !== "success") return;
    const heading = headingRef.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 1279px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      heading.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }, [status, searchCount]);

  function cancelSearch() {
    searchRef.current?.abort();
    searchRef.current = null;
  }

  function openPicker() {
    inputRef.current?.click();
  }

  function setPreview(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    previewRef.current = url;
    setSelectedFile(file);
    setPreviewUrl(url);
    setPendingName(null);
  }

  /** Pins an image that is still loading (a sample or a result) as the query straight away. */
  function setPendingPreview(url: string, name: string) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null; // not a blob URL: nothing to revoke later
    setSelectedFile(null);
    setPreviewUrl(url);
    setPendingName(name);
  }

  function startOver() {
    cancelSearch();
    setPreview(null);
    setStatus("idle");
    setResults([]);
    setError(null);
    setFileError(null);
    setAnnouncement("Photo removed.");
  }

  /** Choosing or dropping a file previews it; the search waits for the button. */
  function handleFiles(files: FileList | null) {
    const candidate = files?.[0];
    if (!candidate) return;

    const problem = files.length > 1 ? "Please choose only one image." : validateImageFile(candidate);
    if (problem) {
      // Keep whatever was there before, and say so next to where the file was chosen
      setFileError(invalidFileError(problem, candidate.name, selectedFile !== null));
      return;
    }
    cancelSearch();
    setPreview(candidate);
    setFileError(null);
    setError(null);
    setResults([]);
    setStatus("ready");
    setAnnouncement(`${candidate.name} selected. Press Find similar products to search.`);
  }

  async function runSearch(file: File) {
    cancelSearch();
    const controller = new AbortController();
    searchRef.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SEARCH_TIMEOUT_MS);
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);

    setStatus("loading");
    setIsSlow(false);
    setResults([]);
    setError(null);
    setFileError(null);
    setAnnouncement(`Searching for products like ${file.name}…`);

    try {
      const response = await searchByImage(file, TOP_K, controller.signal);
      prevRef.current = lastRef.current;
      lastRef.current = { file, results: response.results, elapsedMs: response.elapsedMs };
      setHasPrevious(prevRef.current !== null);
      setResults(response.results);
      setElapsedMs(response.elapsedMs);
      setStatus("success");
      setSearchCount((count) => count + 1);
      setAnnouncement(
        `Found ${response.results.length} similar products in ${(response.elapsedMs / 1000).toFixed(2)} seconds.`,
      );
    } catch (caught) {
      // Cancelled by the user or by a newer action: that action owns the state now
      if (isAbort(caught) && !timedOut) return;

      const uiError = toUiError(timedOut ? new TimeoutError() : caught);
      setResults([]);
      setAnnouncement("");

      if (uiError.fileProblem) {
        // The server couldn't read this file (corrupt, wrong type): keep it in the slot, stamped, and explain
        setFileError(uiError);
        setStatus("rejected");
        return;
      }
      setStatus("error");
      setError(uiError);
      // Connection or catalog problem: update the status badge too
      if (uiError.checkServer) void refresh();
    } finally {
      clearTimeout(timer);
      clearTimeout(slowTimer);
      if (searchRef.current === controller) searchRef.current = null;
    }
  }

  /** Searches with an image from a URL: a sample photo, or a result ("More like this"). */
  async function searchFromUrl(url: string, name: string) {
    cancelSearch();
    const controller = new AbortController();
    searchRef.current = controller;
    setPendingPreview(url, name);
    setStatus("loading");
    setIsSlow(false);
    setError(null);
    setFileError(null);
    setAnnouncement(`Loading ${name}…`);

    try {
      const file = await fetchImageAsFile(url, name, controller.signal);
      if (controller.signal.aborted) return;
      setPreview(file);
      await runSearch(file);
    } catch (caught) {
      if (isAbort(caught)) return;
      setPreview(null); // the pinned image never arrived: don't leave it in the panel
      const uiError = toUiError(caught);
      setResults([]);
      setStatus("error");
      setError(uiError);
      if (uiError.checkServer) void refresh();
    }
  }

  function handleSearch() {
    if (selectedFile) void runSearch(selectedFile);
  }

  function handleSample(sample: Sample) {
    void searchFromUrl(sample.file, `sample-${sample.label.toLowerCase()}.jpg`);
  }

  function handleMoreLikeThis(product: SearchResult) {
    void searchFromUrl(imageUrl(product.image_url), `${product.name}.jpg`);
  }

  function handleCancel() {
    cancelSearch();
    // Go back to the last results instead of an empty start screen
    if (lastRef.current) {
      restore(lastRef.current);
      setAnnouncement("Search cancelled. Showing your previous results.");
      return;
    }
    setStatus(selectedFile ? "ready" : "idle");
    if (!selectedFile) setPreview(null);
    setAnnouncement("Search cancelled.");
  }

  /** Retries the failed search with the photo that is still selected. */
  async function handleRetry() {
    if (error?.checkServer) {
      const latest = await refresh();
      if (!latest?.ok) return; // still down: the server notice explains why
    }
    if (selectedFile) void runSearch(selectedFile);
  }

  async function handleCheckServer() {
    const latest = await refresh();
    // Server is back: the old connection/catalog error no longer applies
    if (latest?.ok && error?.checkServer) {
      setError(null);
      setStatus(selectedFile ? "ready" : "idle");
    }
  }

  const serverDown = health !== null && !health.ok;
  const disabledReason = serverDown ? "Search is unavailable until the server is back. We're checking every 5 seconds." : null;
  const catalogSize = health?.ok ? (health.catalogSize ?? null) : null;
  const verdict = status === "success" ? buildVerdict(results) : null;
  const showStart = status === "idle" || status === "ready" || status === "error" || status === "rejected";
  const hasPhoto = previewUrl !== null;

  const phase: PhotoPhase =
    status === "loading"
      ? "searching"
      : status === "success"
        ? results.length > 0
          ? "matched"
          : "nomatch"
        : status === "rejected" && hasPhoto
          ? "rejected"
          : hasPhoto
            ? "ready"
            : "empty";

  return (
    <div className="min-h-dvh">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = ""; // allow choosing the same file again
        }}
      />

      <header className="sticky top-0 z-20 border-b border-rule bg-paper/95 backdrop-blur-sm supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 md:px-8 xl:px-10">
          <button type="button" onClick={startOver} className="group flex items-center gap-2.5 text-left" aria-label="AI Visual Shopping, start over">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 text-indigo" fill="none" stroke="currentColor" strokeWidth={1.6}>
              <rect x="3.5" y="3.5" width="7" height="9.5" rx="1" />
              <rect x="13.5" y="3.5" width="7" height="9.5" rx="1" className="opacity-45" />
              <rect x="3.5" y="15.5" width="7" height="5" rx="1" className="opacity-45" />
              <rect x="13.5" y="15.5" width="7" height="5" rx="1" className="opacity-45" />
            </svg>
            <span className="text-[1.0625rem] font-semibold tracking-[-0.015em] whitespace-nowrap">AI Visual Shopping</span>
          </button>
          <HealthBadge />
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-8 px-5 py-6 md:px-8 md:py-8 xl:grid-cols-[340px_minmax(0,1fr)] xl:items-start xl:gap-10 xl:px-10 xl:py-10">
        <aside className="xl:sticky xl:top-24">
          <ImageUploader
            phase={phase}
            file={selectedFile}
            pendingName={pendingName}
            previewUrl={previewUrl}
            fileError={fileError}
            disabledReason={disabledReason}
            onPick={openPicker}
            onFiles={handleFiles}
            onSearch={handleSearch}
            onCancel={handleCancel}
            onClear={startOver}
          />
        </aside>

        <main className="flex min-w-0 flex-col gap-8">
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>

          {serverDown && health && (
            <ErrorAlert
              title={health.technical && /catalog|engine/i.test(health.technical) ? "The catalog isn't loaded" : "Search is offline"}
              message={health.detail ?? "The search service isn't responding."}
              status={`Checking again every 5 seconds. Last checked at ${health.checkedAt.toLocaleTimeString()}.`}
              technical={health.technical}
              onRetry={() => void handleCheckServer()}
              retryLabel="Check now"
              busy={checking}
            />
          )}

          {/* When the server notice is shown, it already explains a connection or catalog error */}
          {status === "error" && error && !(serverDown && error.checkServer) && (
            <ErrorAlert
              title={error.title}
              message={error.message}
              technical={error.technical}
              onRetry={selectedFile ? () => void handleRetry() : undefined}
              retryLabel="Try again"
            />
          )}

          {showStart && (
            <SearchStart
              catalogSize={catalogSize}
              photoReady={status === "ready"}
              disabledReason={disabledReason}
              onSample={handleSample}
            />
          )}

          {status === "loading" && <ResultsLoading isSlow={isSlow} />}

          {status === "success" && (
            <ResultsGrid
              results={results}
              verdict={verdict}
              elapsedMs={elapsedMs}
              catalogSize={catalogSize}
              headingRef={headingRef}
              onAnother={openPicker}
              onMoreLikeThis={handleMoreLikeThis}
              disabled={serverDown}
              onBack={hasPrevious ? handleBack : undefined}
            />
          )}
        </main>
      </div>
    </div>
  );
}
