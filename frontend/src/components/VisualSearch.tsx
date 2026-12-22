"use client";

import { useEffect, useRef, useState } from "react";

import CartDrawer, { WishlistDrawer } from "@/components/CartDrawer";
import ErrorAlert from "@/components/ErrorAlert";
import { useHealth } from "@/components/HealthProvider";
import HomeView, { type FeaturedFilter } from "@/components/HomeView";
import ImageUploader, { type PhotoPhase } from "@/components/ImageUploader";
import ProductDetail from "@/components/ProductDetail";
import ResultsGrid, { ResultsLoading } from "@/components/ResultsGrid";
import SearchStart from "@/components/SearchStart";
import StoreFooter from "@/components/StoreFooter";
import StoreHeader from "@/components/StoreHeader";
import { useStore } from "@/components/StoreProvider";
import { fetchImageAsFile, imageUrl, searchByImage, type SearchResult } from "@/lib/api";
import type { StoreProduct } from "@/lib/demo-store";
import { TimeoutError, invalidFileError, toUiError, type UiError } from "@/lib/errors";
import type { Sample } from "@/lib/insights";
import { ACCEPT_ATTRIBUTE, validateImageFile } from "@/lib/validation";

/** idle: nothing chosen · ready: a photo waits for the search button · loading · success · error */
type Status = "idle" | "ready" | "loading" | "success" | "error" | "rejected";

/** home: the store front · search: the photo panel and results */
type View = "home" | "search";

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

  // Store front: which view shows, and the featured-products filter (category or text)
  const { detail, openDetail, closeDetail, notice, dismissNotice, openCart } = useStore();
  const [view, setView] = useState<View>("home");
  const [filter, setFilter] = useState<FeaturedFilter | null>(null);
  const [textQuery, setTextQuery] = useState("");
  const [filterCount, setFilterCount] = useState(0);
  const featuredRef = useRef<HTMLElement>(null);

  // A new view starts at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  // After a category or text search, bring the featured products into view
  useEffect(() => {
    if (filterCount === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    featuredRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [filterCount]);

  function restore(snapshot: Snapshot) {
    cancelSearch();
    setPreview(snapshot.file);
    setResults(snapshot.results);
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
    if (window.matchMedia("(max-width: 1023px)").matches) {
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
    setView("home");
    setAnnouncement("Photo removed.");
  }

  /** The logo and "Home": back to the store front with nothing selected. */
  function goToStore() {
    startOver();
    setFilter(null);
    setTextQuery("");
    setAnnouncement("");
  }

  function applyFilter(next: FeaturedFilter) {
    startOver();
    setFilter(next);
    setFilterCount((count) => count + 1);
    setAnnouncement(
      next.kind === "category" ? `Showing featured ${next.value}.` : `Showing featured products matching ${next.value}.`,
    );
  }

  function handleTextSearch() {
    const query = textQuery.trim();
    if (!query) {
      setFilter(null);
      return;
    }
    applyFilter({ kind: "text", value: query });
  }

  function clearFilter() {
    setFilter(null);
    setTextQuery("");
    setAnnouncement("Showing all featured products.");
  }

  /** Choosing or dropping a file previews it; the search waits for the button. */
  function handleFiles(files: FileList | null) {
    const candidate = files?.[0];
    if (!candidate) return;

    const problem = files.length > 1 ? "Please choose only one image." : validateImageFile(candidate);
    if (problem) {
      // Keep whatever was there before, and say so next to where the file was chosen
      setFileError(invalidFileError(problem, candidate.name, selectedFile !== null));
      setView("search"); // the message is shown in the photo panel
      return;
    }
    cancelSearch();
    setView("search");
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
      setStatus("success");
      setSearchCount((count) => count + 1);
      setAnnouncement(
        `Found ${response.results.length} similar products.`,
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
    setView("search");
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

  function handleMoreLikeThis(product: StoreProduct) {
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
  const disabledReason = serverDown ? "Search isn't available right now. We'll keep trying automatically." : null;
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
    <div className="flex min-h-dvh flex-col">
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

      <StoreHeader
        query={textQuery}
        onQueryChange={setTextQuery}
        onTextSearch={handleTextSearch}
        onPhotoSearch={openPicker}
        photoDisabled={!!disabledReason}
        onHome={goToStore}
        onCategory={(category) => applyFilter({ kind: "category", value: category })}
        activeCategory={filter?.kind === "category" ? filter.value : null}
      />

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <main className="flex-1">
        {serverDown && health && (
          <div className="mx-auto max-w-[1360px] px-5 pt-6 md:px-10">
            <ErrorAlert
              title="Search isn't available right now"
              message="We're having trouble reaching our catalog. We'll keep trying automatically, or you can try again now."
              onRetry={() => void handleCheckServer()}
              retryLabel="Try again"
              busy={checking}
            />
          </div>
        )}

        {view === "home" ? (
          <HomeView
            filter={filter}
            onClearFilter={clearFilter}
            onCategory={(category) => applyFilter({ kind: "category", value: category })}
            onPhotoSearch={openPicker}
            onSample={handleSample}
            onOpenProduct={openDetail}
            onMoreLikeThis={handleMoreLikeThis}
            disabledReason={disabledReason}
            featuredRef={featuredRef}
            catalogSize={health?.ok ? health.catalogSize : undefined}
          />
        ) : (
          <div className="mx-auto max-w-[1360px] px-5 md:px-10">
            <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted">
              <ol className="flex items-center gap-2">
                <li>
                  <button type="button" onClick={goToStore} className="hover:text-accent hover:underline">
                    Home
                  </button>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-ink">
                  Visual search
                </li>
              </ol>
            </nav>
            <h1 className="mt-2 text-sm font-semibold tracking-[0.08em] text-accent uppercase">Visual search</h1>

            <div className="grid gap-8 py-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
              <aside className="lg:sticky lg:top-40">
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

              <div className="flex min-w-0 flex-col gap-8">
                {/* When the server notice is shown, it already explains a connection or catalog error */}
                {status === "error" && error && !(serverDown && error.checkServer) && (
                  <ErrorAlert
                    title={error.title}
                    message={error.message}
                    onRetry={selectedFile ? () => void handleRetry() : undefined}
                    retryLabel="Try again"
                  />
                )}

                {showStart && <SearchStart photoReady={status === "ready"} disabledReason={disabledReason} onSample={handleSample} />}

                {status === "loading" && <ResultsLoading isSlow={isSlow} />}

                {status === "success" && (
                  <ResultsGrid
                    results={results}
                    headingRef={headingRef}
                    queryPreview={previewUrl}
                    onAnother={openPicker}
                    onOpenProduct={openDetail}
                    onMoreLikeThis={handleMoreLikeThis}
                    disabled={serverDown}
                    onBack={hasPrevious ? handleBack : undefined}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <StoreFooter />

      <ProductDetail product={detail} onClose={closeDetail} onMoreLikeThis={handleMoreLikeThis} disabled={serverDown} />
      <CartDrawer />
      <WishlistDrawer onView={openDetail} />

      {/* Confirmations such as "added to your cart"; the region exists first so screen readers announce changes */}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
        {notice && (
          <div key={notice.id} className="mount-in pointer-events-auto flex max-w-md items-center gap-4 rounded-xl bg-espresso px-4 py-3 text-sm text-white shadow-lift">
            <p className="min-w-0 flex-1">{notice.text}</p>
            {notice.text.includes("cart") && (
              <button
                type="button"
                onClick={() => {
                  dismissNotice();
                  openCart();
                }}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                View cart
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
