import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  fetchReckoningDrawsPrizeOverview: vi.fn(),
  fetchReckoningRecentPrizes: vi.fn(),
  fetchMintHistoryByDate: vi.fn(),
}));

vi.mock("@/lib/backend/api/spl/spl-api", () => api);
vi.mock("@/lib/backend/api/peakmonsters/peakmonsters-api", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

import { getRecentWinnersAction } from "@/lib/backend/actions/jackpot-prizes/mintHistory";
import {
  getCachedRecentPrizes,
  getCachedReckoningDrawsOverview,
} from "@/lib/backend/cache/jackpot-cache";

describe("Reckoning mint history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the Reckoning overview and recent-prizes endpoints", async () => {
    const overview = [{ card_detail_id: 1098, total: 1035, total_minted: 0, foils: [] }];
    api.fetchReckoningDrawsPrizeOverview.mockResolvedValue(overview);
    api.fetchReckoningRecentPrizes.mockResolvedValue([]);

    expect((await getCachedReckoningDrawsOverview()).data).toEqual(overview);
    expect((await getCachedRecentPrizes(24, 3)).data).toEqual([]);
    expect(api.fetchReckoningRecentPrizes).toHaveBeenCalledWith(3);
    expect(api.fetchMintHistoryByDate).not.toHaveBeenCalled();
  });

  it("combines all four foils, sorts winners and excludes old mints", async () => {
    const now = Date.now();
    api.fetchReckoningRecentPrizes.mockImplementation(async (foil: number) => [
      { uid: `new-${foil}`, mint_date: new Date(now - foil * 1000).toISOString() },
      { uid: `old-${foil}`, mint_date: new Date(now - 9 * 86400000).toISOString() },
    ]);

    const result = await getRecentWinnersAction(24);
    expect(api.fetchReckoningRecentPrizes.mock.calls.map(([foil]) => foil)).toEqual([1, 2, 3, 4]);
    expect(result.data.map((winner) => [winner.uid, winner.foil])).toEqual([
      ["new-1", 1],
      ["new-2", 2],
      ["new-3", 3],
      ["new-4", 4],
    ]);
  });

  it("surfaces a failed foil rather than reporting incomplete Reckoning winners", async () => {
    api.fetchReckoningRecentPrizes.mockImplementation(async (foil: number) => {
      if (foil === 3) throw new Error("SPL unavailable");
      return [];
    });

    await expect(getRecentWinnersAction(24)).rejects.toThrow("Failed to load all Reckoning");
  });

  it("keeps other editions on their existing recent-mint path", async () => {
    api.fetchMintHistoryByDate.mockResolvedValue([]);
    await getRecentWinnersAction(17);
    expect(api.fetchMintHistoryByDate.mock.calls).toEqual([
      [2, 17],
      [3, 17],
      [4, 17],
    ]);
    expect(api.fetchReckoningRecentPrizes).not.toHaveBeenCalled();
  });
});
