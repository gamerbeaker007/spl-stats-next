"use client";

import { useAsyncData } from "@/hooks/useAsyncData";
import { getRecentWinnersAction } from "@/lib/backend/actions/jackpot-prizes/mintHistory";
import { RecentWinner } from "@/types/jackpot-prizes/shared";

const NO_WINNERS: RecentWinner[] = [];

export function useRecentWinners(edition: number | undefined) {
  const { data, loading, error } = useAsyncData(
    edition === undefined ? null : `recent-winners:${edition}`,
    () => getRecentWinnersAction(edition!),
    { keepPreviousData: false }
  );

  return {
    winners: data?.data ?? NO_WINNERS,
    loading,
    fetchedAt: data?.fetchedAt ?? null,
    // Server action errors are masked in production, so show a fixed message.
    error: error ? "Failed to load recent winners." : null,
  };
}
