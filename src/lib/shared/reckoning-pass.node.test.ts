import { summarizeReckoningPass } from "@/lib/shared/reckoning-pass";
import type { SplReckoningPassDetails } from "@/types/spl/draws";
import { describe, expect, it } from "vitest";

function details(overrides: Partial<SplReckoningPassDetails>): SplReckoningPassDetails {
  return {
    player: "p",
    week: 1,
    tier: null,
    prepay_tier_1: false,
    prepay_tier_2: false,
    prepay_tier_3: false,
    tier_1: 0,
    tier_2: 0,
    tier_3: 0,
    dec_escrow: 0,
    credit_escrow: 0,
    ...overrides,
  };
}

const weeksByTier = (d: SplReckoningPassDetails) =>
  summarizeReckoningPass(d).tiers.map((t) => t.weeks);

describe("summarizeReckoningPass", () => {
  it("prepaid tier I covers all 52 weeks", () => {
    expect(weeksByTier(details({ prepay_tier_1: true, tier: 1 }))).toEqual([52, 0, 0]);
  });

  it("upgrading the current week moves it from the prepaid tier (game: I 51/52, II 1/52)", () => {
    expect(weeksByTier(details({ prepay_tier_1: true, tier: 2 }))).toEqual([51, 1, 0]);
  });

  it("future upgrades add to the current week (game: II 2/52)", () => {
    expect(weeksByTier(details({ prepay_tier_1: true, tier: 2, tier_2: 1 }))).toEqual([50, 2, 0]);
  });

  it("only counts remaining weeks of a prepaid pass", () => {
    expect(weeksByTier(details({ prepay_tier_2: true, tier: 2, week: 10, tier_3: 3 }))).toEqual([
      0, 40, 3,
    ]);
  });

  it("uses the highest prepaid tier as the base", () => {
    const summary = summarizeReckoningPass(
      details({ prepay_tier_1: true, prepay_tier_2: true, tier: 2 })
    );
    expect(summary.prepaidTier).toBe(2);
    expect(summary.tiers.map((t) => t.weeks)).toEqual([0, 52, 0]);
  });

  it("without a prepaid pass counts only bought weeks", () => {
    const summary = summarizeReckoningPass(details({ tier: 1, tier_1: 2, tier_3: 1 }));
    expect(summary.prepaidTier).toBeNull();
    expect(summary.tiers.map((t) => t.weeks)).toEqual([3, 0, 1]);
  });

  it("no pass this week", () => {
    const summary = summarizeReckoningPass(details({ tier: 0 }));
    expect(summary.currentTier).toBeNull();
    expect(summary.tiers.map((t) => t.weeks)).toEqual([0, 0, 0]);
  });
});
