import { describe, expect, it } from "vitest";
import {
  getCombinableLevels,
  isCombineReflected,
  selectCardsToCombine,
  type CombineCardState,
} from "@/lib/shared/buy-missing-cc";

function card(uid: string, level: number, bcx: number): CombineCardState {
  return {
    uid,
    level,
    bcx,
    onWagon: false,
    onLand: false,
    inSet: false,
    listed: false,
    delegatedTo: null,
  };
}

describe("confirmed card combines", () => {
  const rates = [1, 2, 4, 6, 8];
  const original = [card("base", 1, 1), card("a", 1, 1), card("b", 1, 2), card("c", 1, 4)];
  const combine = { cardUids: ["base", "a", "b"], totalBcx: 4, targetLevel: 3 };

  it("waits for the consumed cards and the combined BCX, not just a successful transaction", () => {
    expect(isCombineReflected(original, combine)).toBe(false);
    expect(isCombineReflected([card("base", 3, 4), card("a", 1, 1)], combine)).toBe(false);
    expect(isCombineReflected([card("base", 1, 1)], combine)).toBe(false);
    expect(isCombineReflected([card("base", 1, 4)], combine)).toBe(false);
    expect(isCombineReflected([card("base", 3, 4), card("c", 1, 4)], combine)).toBe(true);
  });

  it("allows another upgrade using refreshed UIDs after a partial combine", () => {
    const refreshed = [card("base", 3, 4), card("c", 1, 4)];
    expect(
      getCombinableLevels({
        combineRates: rates,
        currentLevel: 3,
        totalOwnedCc: 8,
        allCards: refreshed,
      })
    ).toEqual([4, 5]);
    expect(
      selectCardsToCombine({ combineRates: rates, targetLevel: 5, cards: refreshed })?.cardUids
    ).toEqual(["base", "c"]);
  });

  it("offers no further upgrade when the combined card reached its maximum", () => {
    const refreshed = [card("base", 5, 8)];
    expect(
      isCombineReflected(refreshed, {
        cardUids: ["base", "a", "b", "c"],
        totalBcx: 8,
        targetLevel: 5,
      })
    ).toBe(true);
    expect(
      getCombinableLevels({
        combineRates: rates,
        currentLevel: 5,
        totalOwnedCc: 8,
        allCards: refreshed,
      })
    ).toEqual([]);
  });
});
