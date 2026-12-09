import { calculateEnergy } from "@/lib/utils";
import { describe, expect, it } from "vitest";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

describe("calculateEnergy", () => {
  it("regenerates 1 per hour", () => {
    expect(calculateEnergy(10, hoursAgo(5))).toBe(15);
  });

  it("stops regenerating at 50", () => {
    expect(calculateEnergy(40, hoursAgo(30))).toBe(50);
  });

  it("keeps a balance above 50 (potions, purchases)", () => {
    expect(calculateEnergy(100, hoursAgo(30))).toBe(100);
  });

  it("uses a raised regen cap (Tier III Reckoning pass)", () => {
    expect(calculateEnergy(40, hoursAgo(50), 75)).toBe(75);
    expect(calculateEnergy(60, hoursAgo(5), 75)).toBe(65);
  });
});
