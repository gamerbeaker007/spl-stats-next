"use client";

import { useAsyncData } from "@/hooks/useAsyncData";
import { useSplSession } from "@/hooks/useSplSession";
import { type MarketListingRow, fetchMarketListingRows } from "@/lib/frontend/spl-browser-api";
import type { FetchMarketListingsByCardParams } from "@/types/purchase/purchase-plan";

const NO_ROWS: MarketListingRow[] = [];

/**
 * Live listings of one card (`null` = nothing to load); a new `refreshVersion`
 * reloads. SPL only returns them to a logged-in player: `needsSignIn` is true
 * while this browser has no SPL login, and signing in loads them.
 */
export function useMarketListings(
  params: FetchMarketListingsByCardParams | null,
  refreshVersion: number
) {
  const session = useSplSession();
  const { data, loading, error } = useAsyncData(
    params && session ? JSON.stringify([params, refreshVersion, session.username]) : null,
    () => fetchMarketListingRows(params!),
    { errorMessage: "Failed to load market listings" }
  );
  return {
    rows: data ?? NO_ROWS,
    loading,
    error,
    needsSignIn: params !== null && session === null,
  };
}
