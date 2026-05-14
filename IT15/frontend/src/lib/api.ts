/**
 * API client for the external ASP.NET backend.
 *
 * Resolution order for the base URL:
 *   1. `VITE_API_BASE_URL` (set at build time, e.g. https://api.example.com)
 *   2. `/api` (relative — assumes the SPA is hosted on the same IIS site as the API)
 */
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ?? "/api";

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query?: ApiRequestOptions["query"]): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

/**
 * Read the current userId from localStorage for the X-User-Id header.
 * This is defined inline to avoid circular imports with auth-store.
 */
function getStoredUserId(): string | null {
  try {
    const raw = localStorage.getItem("brewlytics.session");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.userId ? String(parsed.userId) : null;
  } catch {
    return null;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  { body, query, headers, ...init }: ApiRequestOptions = {},
): Promise<T> {
  // Inject X-User-Id header for authenticated requests
  const authHeaders: Record<string, string> = {};
  const userId = getStoredUserId();
  if (userId && userId !== "0") {
    authHeaders["X-User-Id"] = userId;
  }

  const res = await fetch(buildUrl(path, query), {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...authHeaders,
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    // Try to extract user-friendly error message from response
    try {
      const text = await res.text();
      if (text) {
        // Try to parse as JSON and extract error message
        try {
          const json = JSON.parse(text);
          if (json.error) {
            throw new Error(json.error);
          }
        } catch {
          // If not JSON, use the text as-is
          throw new Error(text);
        }
      }
    } catch (e) {
      // If we already threw an error with a message, re-throw it
      if (e instanceof Error && e.message) {
        throw e;
      }
    }
    // Fallback to generic message without exposing HTTP details
    throw new Error("An error occurred. Please try again.");
  }

  if (res.status === 204) return undefined as T;
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

export const api = {
  get: <T = unknown>(path: string, opts?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "GET" }),
  post: <T = unknown>(path: string, body?: unknown, opts?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "POST", body }),
  put: <T = unknown>(path: string, body?: unknown, opts?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "PUT", body }),
  patch: <T = unknown>(path: string, body?: unknown, opts?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "PATCH", body }),
  delete: <T = unknown>(path: string, opts?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...opts, method: "DELETE" }),
};

// ----------------------------------------------------------------------------
// React hook helpers
// ----------------------------------------------------------------------------
import { useEffect, useRef, useState, useCallback } from "react";

export interface UseApiState<T> {
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
  refresh: () => void;
}

/**
 * Fetch a GET endpoint when the component mounts (and whenever `path` changes).
 * Returns `data`, `error`, `loading`, and a `refresh` function for manual reloads.
 *
 *   const { data: products, loading, refresh } = useApi<Product[]>("/products");
 */
export function useApi<T = unknown>(
  path: string | null,
  query?: ApiRequestOptions["query"],
): UseApiState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  // Stable serialized query so we can use it as a dep without ref churn.
  const queryKey = query ? JSON.stringify(query) : "";
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!path) return;
    setLoading(true);
    setError(undefined);
    apiRequest<T>(path, { method: "GET", query })
      .then((res) => {
        if (aliveRef.current) setData(res);
      })
      .catch((e: unknown) => {
        if (aliveRef.current) setError(e instanceof Error ? e : new Error(String(e)));
      })
      .finally(() => {
        if (aliveRef.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, queryKey, tick]);

  const refresh = useCallback(() => setTick((n) => n + 1), []);
  return { data, error, loading, refresh };
}
