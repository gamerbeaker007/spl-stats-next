"use client";

import { getSplSession, subscribeSplSession, type SplSession } from "@/lib/frontend/spl-session";
import { useSyncExternalStore } from "react";

/** The user's SPL login in this browser: `undefined` until hydrated, `null` when there is none. */
export function useSplSession(): SplSession | null | undefined {
  return useSyncExternalStore<SplSession | null | undefined>(
    subscribeSplSession,
    getSplSession,
    () => undefined
  );
}
