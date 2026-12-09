"use server";

import { RECKONING_EDITION } from "@/lib/shared/edition-utils";
import { getCachedMintHistory, getCachedRecentPrizes } from "@/lib/backend/cache/jackpot-cache";
import { MintHistoryResponse, RecentWinner } from "@/types/jackpot-prizes/shared";
import type { CachedData } from "@/types/jackpot-prizes/freshness";

export async function getMintHistoryAction(
  foil: number,
  cardId: number
): Promise<CachedData<MintHistoryResponse>> {
  return await getCachedMintHistory(foil, cardId);
}

export async function getRecentWinnersAction(
  edition: number = 14
): Promise<CachedData<RecentWinner[]>> {
  const isReckoning = edition === RECKONING_EDITION;
  // Reckoning draws also award regular gold foils.
  const foilTypes = isReckoning ? [1, 2, 3, 4] : [2, 3, 4];

  // Cached per foil, so a failed foil is retried next time instead of cached as empty.
  const results = await Promise.allSettled(
    foilTypes.map((foil) => getCachedRecentPrizes(edition, foil))
  );

  // Reckoning fails as a whole: its carousel is the page's main winners view, so a missing
  // foil would silently look like "no winners". Other editions keep the foils that loaded.
  if (isReckoning && results.some((result) => result.status === "rejected")) {
    throw new Error("Failed to load all Reckoning recent prizes");
  }

  const combined: RecentWinner[] = [];
  const fetchedAtValues: string[] = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      const foil = foilTypes[index];
      fetchedAtValues.push(result.value.fetchedAt);
      result.value.data.forEach((item) => {
        combined.push({ ...item, foil });
      });
    }
  });

  combined.sort(
    (a, b) => new Date(b.mint_date ?? 0).getTime() - new Date(a.mint_date ?? 0).getTime()
  );

  if (fetchedAtValues.length === 0) {
    throw new Error("Failed to load recent jackpot winners");
  }

  // Filter to last 8 days
  const cutoff = Date.now() - 8 * 24 * 60 * 60 * 1000;
  return {
    data: combined.filter((item) => item.mint_date && new Date(item.mint_date).getTime() >= cutoff),
    fetchedAt: fetchedAtValues.sort((a, b) => Date.parse(a) - Date.parse(b))[0],
  };
}
