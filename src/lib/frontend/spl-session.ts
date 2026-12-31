"use client";

import { SPL_JWT_COOKIE } from "@/lib/shared/token-constants";

/**
 * The logged-in user's own SPL JWT as the browser sees it, for authenticated
 * reads sent straight to SPL (`spl-browser-api.ts`).
 *
 * `loginAction` gets it from SPL and sets it as a cookie that is deliberately
 * NOT httpOnly: the browser has to put it in the `Authorization` header itself.
 * The server never trusts or reads this cookie — the app's own login is the
 * signed `spl_user_id` session. Tokens of monitored accounts stay encrypted in
 * the database and never reach the browser.
 */
export interface SplSession {
  username: string;
  token: string;
}

const listeners = new Set<() => void>();
// Keeps the snapshot's identity while the cookie holds the same token
// (useSyncExternalStore compares by reference).
let cached: SplSession | null = null;

function decodePayload(token: string): { sub?: unknown; exp?: unknown } {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return {};
  }
}

function readCookie(): string | null {
  for (const part of document.cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SPL_JWT_COOKIE) return decodeURIComponent(rest.join("=")) || null;
  }
  return null;
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** The live session, or null without a cookie or with an unreadable / expired token. */
export function getSplSession(): SplSession | null {
  if (typeof document === "undefined") return null;
  const token = readCookie();
  if (!token) return null;

  const { sub, exp } = decodePayload(token);
  if (typeof sub !== "string") return null;
  if (typeof exp === "number" && exp * 1000 <= Date.now()) return null;
  if (cached?.token !== token) cached = { username: sub.toLowerCase(), token };
  return cached;
}

/** Call after the server set or replaced the cookie (login). */
export function splSessionChanged() {
  notify();
}

/** Drops the token in this browser. Pass `token` to leave a newer one alone. */
export function clearSplSession(token?: string) {
  if (token !== undefined && readCookie() !== token) return;
  document.cookie = `${SPL_JWT_COOKIE}=; Max-Age=0; Path=/; SameSite=Strict`;
  notify();
}

/** For `useSyncExternalStore`; re-checks on focus to follow logins in other tabs. */
export function subscribeSplSession(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("focus", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("focus", listener);
  };
}
