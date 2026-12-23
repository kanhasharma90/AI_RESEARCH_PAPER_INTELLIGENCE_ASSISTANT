import type {
  ChatResponse,
  HealthResponse,
  PapersResponse,
  SearchResponse,
  StatsResponse,
} from "../types/api";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly kind: "network" | "http";
  readonly status?: number;

  constructor(message: string, kind: "network" | "http", status?: number) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

/** FastAPI returns `detail` as a string, or a list for validation errors. */
function describeDetail(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item
          ? String((item as { msg: unknown }).msg)
          : null,
      )
      .filter((part): part is string => Boolean(part));
    return parts.length ? parts.join("; ") : null;
  }
  return null;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      `Can't reach the API at ${API_BASE_URL}. Start the backend with "uvicorn api:app --port 8000" and try again.`,
      "network",
    );
  }

  if (!response.ok) {
    let message = `The API returned an error (HTTP ${response.status}).`;
    try {
      const body = await response.json();
      message = describeDetail(body?.detail) ?? message;
    } catch {
      // Body was not JSON: keep the generic message.
    }
    throw new ApiError(message, "http", response.status);
  }

  return (await response.json()) as T;
}

function postJson<T>(path: string, body: unknown, signal?: AbortSignal) {
  return request<T>(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    signal,
  );
}

export const getHealth = (signal?: AbortSignal) =>
  request<HealthResponse>("/health", {}, signal);

export const getStats = (signal?: AbortSignal) =>
  request<StatsResponse>("/stats", {}, signal);

export const listPapers = (
  params: { q: string; page: number; pageSize: number },
  signal?: AbortSignal,
) => {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.pageSize),
  });
  if (params.q.trim()) query.set("q", params.q.trim());
  return request<PapersResponse>(`/papers?${query}`, {}, signal);
};

export const searchChunks = (
  query: string,
  topK: number,
  signal?: AbortSignal,
) => postJson<SearchResponse>("/search", { query, top_k: topK }, signal);

export const askQuestion = (
  question: string,
  topK: number,
  signal?: AbortSignal,
) => postJson<ChatResponse>("/chat", { question, top_k: topK }, signal);
