// Typed client for the FastAPI backend (backend/main.py).

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export type SearchResult = {
  rank: number;
  product_id: number;
  name: string;
  similarity_score: number;
  image_url: string;
  category: string;
  article_type: string;
  colour: string;
  gender: string;
};

export type SearchResponse = {
  count: number;
  results: SearchResult[];
  /** Round trip measured in the browser, in milliseconds */
  elapsedMs: number;
};

export type HealthStatus = {
  ok: boolean;
  catalogSize?: number;
  /** Shopper-facing explanation when not ok */
  detail?: string;
  /** Technical detail for the demo operator */
  technical?: string;
  checkedAt: Date;
};

/** Error with the HTTP status (0 = network failure) and the backend's message. */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export const unreachableTechnical = () => `No response from the backend at ${API_URL}.`;

/** Turns a relative backend path (e.g. /api/products/1550/image) into a full URL. */
export function imageUrl(path: string): string {
  return path.startsWith("http") ? path : `${API_URL}${path}`;
}

async function readDetail(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
  } catch {
    // Body is not JSON: fall through to the generic message
  }
  return `Request failed (HTTP ${response.status}).`;
}

export async function checkHealth(signal?: AbortSignal): Promise<HealthStatus> {
  try {
    const response = await fetch(`${API_URL}/api/health`, { signal, cache: "no-store" });
    const body = await response.json().catch(() => ({}));

    if (response.ok && body.status === "ok") {
      return { ok: true, catalogSize: body.catalog_size, checkedAt: new Date() };
    }
    return {
      ok: false,
      detail: "The product catalog isn't loaded, so search can't run yet.",
      technical: body.detail ?? `Server returned HTTP ${response.status}.`,
      checkedAt: new Date(),
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return {
      ok: false,
      detail: "The search service isn't responding.",
      technical: unreachableTechnical(),
      checkedAt: new Date(),
    };
  }
}

export async function searchByImage(
  file: File,
  topK = 10,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("top_k", String(topK));

  const started = performance.now();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/search`, { method: "POST", body: form, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(unreachableTechnical(), 0);
  }

  if (!response.ok) {
    throw new ApiError(await readDetail(response), response.status);
  }

  const body = (await response.json()) as Omit<SearchResponse, "elapsedMs">;
  return { ...body, elapsedMs: performance.now() - started };
}

/** Loads an image by URL as a File, so it can be searched like an upload. */
export async function fetchImageAsFile(url: string, name: string, signal?: AbortSignal): Promise<File> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(`Could not load ${url}.`, 0);
  }
  if (!response.ok) throw new ApiError(`Could not load ${url} (HTTP ${response.status}).`, response.status);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type || "image/jpeg" });
}
