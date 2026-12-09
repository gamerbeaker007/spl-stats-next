import { countFoilMints } from "@/lib/shared/mint-counts";
import type { MintHistoryItem } from "@/types/jackpot-prizes/shared";
import { describe, expect, it } from "vitest";

const fake = (i: number): MintHistoryItem => ({
  uid: `FAKE_UID_${i}`,
  mint: `${i}`,
  mint_player: null,
});
const owned = (i: number): MintHistoryItem => ({ uid: `B-${i}`, mint: `${i}`, mint_player: "p" });
const drawPlaceholder = (i: number): MintHistoryItem => ({
  uid: `B24-${i}`,
  mint: `${i}`,
  mint_player: "",
  mint_tx: "reckoning_draw_foil_mint",
});

describe("countFoilMints", () => {
  it("uses SPL total_minted even when the mints list misses a minted card (Eris Bimblenok)", () => {
    const mints = [fake(1), fake(2), owned(3), owned(4), fake(5), owned(8)];
    expect(countFoilMints({ total: 10, total_minted: 4, mints })).toEqual({
      minted: 4,
      total: 10,
    });
  });

  it("excludes unclaimed Reckoning draw mints (Leeroy Longshot)", () => {
    const mints = Array.from({ length: 15 }, (_, i) => drawPlaceholder(i + 1));
    expect(countFoilMints({ total: 15, total_minted: 15, mints })).toEqual({
      minted: 0,
      total: 15,
    });
  });

  it("counts a claimed Reckoning draw mint", () => {
    const mints = [{ ...drawPlaceholder(1), mint_player: "winner" }, drawPlaceholder(2)];
    expect(countFoilMints({ total: 2, total_minted: 2, mints }).minted).toBe(1);
  });

  it("leaves cards without mint history at 0 / 0 (Jolius Blast)", () => {
    expect(countFoilMints({ total: 0, total_minted: 0, mints: [] })).toEqual({
      minted: 0,
      total: 0,
    });
  });
});
