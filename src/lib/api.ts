const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
const TOKEN_KEY = "turfzy_token";
const REFRESH_KEY = "turfzy_refresh_token";
const SESSION_COOKIE = "turfzy_session";
const TOKEN_COOKIE = "turfzy_access_token";
const REFRESH_COOKIE = "turfzy_refresh_token";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export const UNAUTHORIZED_EVENT = "turfzy-unauthorized";

export type ApiFailure = { success: false; message: string; status?: number; data?: unknown };

let refreshPromise: Promise<string | null> | null = null;
let unauthorizedNotified = false;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const prefix = `${name}=`;
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith(prefix));
    if (!match) return null;
    const raw = match.slice(prefix.length);
    return raw ? decodeURIComponent(raw) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === "undefined") return;
  try {
    const secure =
      typeof window !== "undefined" && window.location.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
  } catch {
    // Cookie storage may be unavailable
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored && stored !== "dev_player_session") return stored;
    if (stored === "dev_player_session") {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore localStorage access errors in restricted Safari contexts
  }

  const cookieToken = readCookie(TOKEN_COOKIE);
  if (cookieToken && cookieToken !== "dev_player_session") {
    try {
      localStorage.setItem(TOKEN_KEY, cookieToken);
    } catch {
      // Ignore
    }
    return cookieToken;
  }

  return null;
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(REFRESH_KEY);
    if (stored) return stored;
  } catch {
    // Ignore
  }
  return readCookie(REFRESH_COOKIE);
}

export function saveToken(accessToken: string, refreshToken?: string | null) {
  if (!accessToken) return;
  unauthorizedNotified = false;
  try {
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_KEY, refreshToken);
    }
  } catch {
    // Storage is optional in private mode
  }
  writeCookie(SESSION_COOKIE, "1", THIRTY_DAYS);
  writeCookie(TOKEN_COOKIE, accessToken, THIRTY_DAYS);
  if (refreshToken) {
    writeCookie(REFRESH_COOKIE, refreshToken, THIRTY_DAYS);
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // Storage is optional
  }
  writeCookie(SESSION_COOKIE, "", 0);
  writeCookie(TOKEN_COOKIE, "", 0);
  writeCookie(REFRESH_COOKIE, "", 0);
}

function notifyUnauthorizedOnce() {
  if (unauthorizedNotified) return;
  unauthorizedNotified = true;
  clearToken();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const rt = getRefreshToken();
  if (!rt) return null;

  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/v3/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) return null;
      const body = await res.json().catch(() => ({}));
      const nextAccess =
        body?.accessToken ?? body?.data?.accessToken ?? null;
      const nextRefresh =
        body?.refreshToken ?? body?.data?.refreshToken ?? rt;
      if (typeof nextAccess === "string" && nextAccess) {
        saveToken(nextAccess, nextRefresh);
        return nextAccess;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  isRetry = false
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  const isPublicAuthPath =
    path.startsWith("/api/v3/auth/user/") ||
    path.startsWith("/api/v3/auth/owner/") ||
    path === "/api/v3/auth/refresh";

  if (token && !isPublicAuthPath) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutMs = options.body instanceof FormData ? 30000 : 12000;
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const abortFromCaller = () => controller.abort();
  options.signal?.addEventListener("abort", abortFromCaller, { once: true });

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      cache: options.cache ?? "no-store",
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted && !options.signal?.aborted) {
      throw {
        success: false,
        message: "The server is taking too long to respond. Please try again.",
        status: 408,
      } satisfies ApiFailure;
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abortFromCaller);
  }

  if (response.status === 401 && !path.includes("/api/v3/auth/")) {
    if (!isRetry && getRefreshToken()) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return api<T>(path, options, true);
      }
    }
    notifyUnauthorizedOnce();
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw {
      success: false,
      message: data.message ?? "Something went wrong. Please try again.",
      status: response.status,
      data,
    } satisfies ApiFailure;
  }
  return data as T;
}

export async function fetchAuthorizedBlob(path: string, isRetry = false): Promise<Blob> {
  const token = getToken();
  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, { headers });
  if (response.status === 401) {
    if (!isRetry && getRefreshToken()) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return fetchAuthorizedBlob(path, true);
      }
    }
    notifyUnauthorizedOnce();
    throw {
      success: false,
      message: "Session expired. Please sign in again.",
      status: 401,
    } satisfies ApiFailure;
  }
  if (!response.ok) {
    throw {
      success: false,
      message: "Unable to download file.",
      status: response.status,
    } satisfies ApiFailure;
  }
  return response.blob();
}

export const request = <T>(path: string, method = "GET", body?: unknown) =>
  api<T>(path, {
    method,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
        ? body
        : JSON.stringify(body),
  });
