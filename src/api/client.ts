/**
 * The only place the app talks to the API.
 *
 * - Same origin only (`/mcode/api`); cookies are sent with `credentials: "same-origin"`.
 * - The session cookie is HttpOnly: this code never sees it and nothing is put in localStorage.
 * - Every POST carries the CSRF token: read from the XSRF-TOKEN cookie, sent in X-XSRF-TOKEN.
 * - Errors come back as `{ error: "<message safe to show>" }`.
 */

export const API_BASE = "/mcode/api";

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfterSeconds?: number;

  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

/** Called once by AuthProvider: any 401 from a logged-in call ends the session in the app. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const c = part.trim();
    if (c.startsWith(prefix)) return decodeURIComponent(c.substring(prefix.length));
  }
  return null;
}

/** Makes sure an XSRF-TOKEN cookie exists (the API issues one on GET /auth/csrf). */
export async function ensureCsrfToken(force = false): Promise<void> {
  if (!force && readCookie("XSRF-TOKEN")) return;
  await fetch(`${API_BASE}/auth/csrf`, { credentials: "same-origin", cache: "no-store" });
}

const GENERIC_ERROR = "Something went wrong. Check your connection and try again.";

async function toApiError(response: Response): Promise<ApiError> {
  let message = GENERIC_ERROR;
  try {
    const body = await response.json();
    if (body && typeof body.error === "string") message = body.error;
  } catch {
    // not JSON (e.g. a proxy error page): keep the generic message
  }
  const retry = Number(response.headers.get("Retry-After"));
  return new ApiError(response.status, message, Number.isFinite(retry) && retry > 0 ? retry : undefined);
}

interface RequestOptions {
  signal?: AbortSignal;
  /** For the OTP verify call, a 401 means "wrong code", not "session ended". */
  allow401?: boolean;
}

async function request<T>(method: "GET" | "POST", path: string, body: unknown, options: RequestOptions, retried = false): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (method === "POST") {
    await ensureCsrfToken();
    const token = readCookie("XSRF-TOKEN");
    if (token) headers["X-XSRF-TOKEN"] = token;
    if (body !== undefined) headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: options.signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "Cannot reach the server. Check your internet connection and try again.");
  }

  if (response.ok) {
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  const error = await toApiError(response);
  // Stale CSRF token (e.g. after login or a server restart): get a fresh one and retry once.
  if (response.status === 403 && method === "POST" && !retried) {
    await ensureCsrfToken(true);
    return request<T>(method, path, body, options, true);
  }
  if (response.status === 401 && !options.allow401 && onUnauthorized) {
    onUnauthorized();
  }
  throw error;
}

export function apiGet<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return request<T>("GET", path, undefined, options);
}

export function apiPost<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  return request<T>("POST", path, body, options);
}
