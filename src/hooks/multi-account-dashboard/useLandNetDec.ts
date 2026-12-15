"use client";

import { useAsyncData } from "@/hooks/useAsyncData";
import { getLandTokenPricesAction } from "@/lib/backend/actions/marketplace-assets-actions";
import { fetchLandResourcePools, fetchPlayerLandDeeds } from "@/lib/frontend/spl-browser-api";
import { calculateLandNetDec } from "@/lib/shared/land-net-dec";
import type { LandNetDecSummary } from "@/types/land/landNetDec";

/** Net DEC per hour of the account's land worksites (browser, live). */
export function useLandNetDec(username: string, options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const { data, loading, error, refetch } = useAsyncData<LandNetDecSummary>(
    enabled && username ? `land-net-dec:${username.toLowerCase()}` : null,
    async () => {
      const [deeds, pools, prices] = await Promise.all([
        fetchPlayerLandDeeds(username),
        fetchLandResourcePools(),
        getLandTokenPricesAction(),
      ]);
      return calculateLandNetDec(deeds, pools, prices);
    },
    { errorMessage: "Failed to load land production" }
  );
  return { data: data ?? null, loading, error, refetch };
}
