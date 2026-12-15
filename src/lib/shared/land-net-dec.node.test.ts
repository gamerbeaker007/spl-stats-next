import { calculateLandNetDec } from "@/lib/shared/land-net-dec";
import { getLandTokenIconUrl } from "@/lib/shared/land-deed-utils";
import { describe, expect, it } from "vitest";

const pool = (token_symbol: string, priceDec: number) => ({
  token_symbol,
  dec_price: 1 / priceDec,
  resource_quantity: "100",
  dec_quantity: "100",
});
const prices = { dec: 0.001, sps: 0.008 };
const pools = [
  pool("GRAIN", 0.01),
  pool("WOOD", 0.02),
  pool("IRON", 0.2),
  pool("TIN", 0.3),
  pool("COPPER", 0.4),
  pool("RHODIUM", 0.5),
  pool("VANADIUM", 0.6),
  pool("TRIFOIL", 2),
  pool("AURA", 3),
  pool("SEED", 4),
];

describe("land resource icons", () => {
  it("uses the reference icons for the new production resources and keeps the unknown-token fallback", () => {
    for (const token of [
      "ore",
      "tin",
      "copper",
      "rhodium",
      "vanadium",
      "virtulium",
      "seed",
      "sparkstone",
      "storm",
      "soul",
      "helio",
      "essence",
      "trifoil",
    ]) {
      expect(getLandTokenIconUrl(token)).toBe(
        `https://d36mxiodymuqjm.cloudfront.net/website/land/resources/${token}_200.webp`
      );
    }
    expect(getLandTokenIconUrl("unknown")).toBeNull();
  });
});

describe("calculateLandNetDec", () => {
  it("uses liquid pool prices for new resources and SPS token prices, after tax and without fees", () => {
    const result = calculateLandNetDec(
      {
        worksite_details: [
          { deed_uid: "seed", token_symbol: "SEED", rewards_per_hour: 10, grain_req_per_hour: 50 },
          { deed_uid: "aura", token_symbol: "AURA", rewards_per_hour: 2 },
          { deed_uid: "sps", token_symbol: "SPS", rewards_per_hour: 1 },
        ],
        staking_details: [],
      },
      pools,
      prices
    );
    expect(result.netDecPerHour).toBeCloseTo(9 * 4 + 1.8 * 3 + 0.9 * 8 - 50 * 0.01);
    expect(result.rows.find((row) => row.resource === "AURA")?.priceDec).toBe(3);
    expect(result.unpricedResources).toEqual([]);
  });

  it("estimates ore split using base PP and nets recipe consumption against individual ores", () => {
    const result = calculateLandNetDec(
      {
        deeds: [{ deed_uid: "mine", structure_type: "Ore Mine" }],
        worksite_details: [
          { deed_uid: "mine", token_symbol: "IRON", rewards_per_hour: 100, grain_req_per_hour: 0 },
          {
            deed_uid: "sps",
            token_symbol: "SPS",
            grain_req_per_hour: 0,
            site_efficiency: 0.5,
            resource_recipe: [{ symbol: "IRON", qty: 0.01 }],
          },
        ],
        staking_details: [
          { deed_uid: "mine", total_base_pp_after_cap: 100_000 },
          { deed_uid: "sps", total_base_pp_after_cap: 1000 },
        ],
      },
      pools,
      prices
    );
    const expected = { IRON: 0.7, TIN: 0.21, COPPER: 0.05, RHODIUM: 0.03, VANADIUM: 0.01 };
    for (const [symbol, share] of Object.entries(expected)) {
      expect(result.rows.find((row) => row.resource === symbol)?.producedPerHour).toBeCloseTo(
        90 * share
      );
    }
    expect(result.rows.find((row) => row.resource === "IRON")?.consumedPerHour).toBe(5);
    expect(result.netDecPerHour).toBeCloseTo(
      58 * 0.2 + 18.9 * 0.3 + 4.5 * 0.4 + 2.7 * 0.5 + 0.9 * 0.6
    );
  });

  it("includes untaxed keep and castle TRIFOIL without their tax vault or grain upkeep", () => {
    const result = calculateLandNetDec(
      {
        worksite_details: [
          { deed_uid: "keep", token_symbol: "TAX", rewards_per_hour: 10, grain_req_per_hour: 99 },
          { deed_uid: "castle", token_symbol: "TAX", rewards_per_hour: 20 },
        ],
        staking_details: [],
      },
      pools,
      prices
    );
    expect(result.worksiteCount).toBe(2);
    expect(result.rows).toEqual([
      {
        resource: "TRIFOIL",
        producedPerHour: 30,
        consumedPerHour: 0,
        priceDec: 2,
        netDecPerHour: 60,
      },
    ]);
  });

  it("interpolates the minimum ore split at 50k base PP", () => {
    const result = calculateLandNetDec(
      {
        worksite_details: [
          {
            deed_uid: "mine",
            token_symbol: "ORE",
            worksite_type: "Ore Mine",
            rewards_per_hour: 100,
            grain_req_per_hour: 0,
          },
        ],
        staking_details: [{ deed_uid: "mine", total_base_pp_after_cap: 50_000 }],
      },
      pools,
      prices
    );
    const expected = { IRON: 0.8, TIN: 0.155, COPPER: 0.025, RHODIUM: 0.015, VANADIUM: 0.005 };
    for (const [symbol, share] of Object.entries(expected)) {
      expect(result.rows.find((row) => row.resource === symbol)?.producedPerHour).toBeCloseTo(
        90 * share
      );
    }
  });

  it("uses grain fallback and only grain costs during construction", () => {
    const result = calculateLandNetDec(
      {
        worksite_details: [
          {
            deed_uid: "mine",
            token_symbol: "ORE",
            worksite_type: "Ore Mine",
            is_construction: true,
            rewards_per_hour: 10,
            site_efficiency: 0.5,
            resource_recipe: [{ symbol: "WOOD", qty: 1 }],
          },
        ],
        staking_details: [
          {
            deed_uid: "mine",
            total_base_pp_after_cap: 1000,
            grain_food_discount: -0.1,
            lite_food_discount: -0.2,
          },
        ],
      },
      pools,
      prices
    );
    expect(result.rows.find((row) => row.resource === "GRAIN")?.consumedPerHour).toBeCloseTo(3.5);
    expect(result.rows.find((row) => row.resource === "IRON")?.producedPerHour).toBe(9);
    expect(result.rows.find((row) => row.resource === "WOOD")).toBeUndefined();
  });

  it("reports an unavailable total for missing or empty pool prices, not for untradeable RESEARCH", () => {
    const result = calculateLandNetDec(
      {
        worksite_details: [
          { deed_uid: "a", token_symbol: "AURA", rewards_per_hour: 10 },
          { deed_uid: "b", token_symbol: "RESEARCH", rewards_per_hour: 5 },
        ],
        staking_details: [],
      },
      [{ ...pool("AURA", 3), dec_quantity: 0 }],
      prices
    );
    expect(result.netDecPerHour).toBeNull();
    expect(result.unpricedResources).toEqual(["AURA"]);
    expect(result.rows.find((row) => row.resource === "RESEARCH")?.netDecPerHour).toBe(0);
  });

  it("rejects malformed recipes rather than hiding missing costs", () => {
    expect(() =>
      calculateLandNetDec(
        {
          worksite_details: [
            { deed_uid: "x", token_symbol: "SPS", resource_recipe: [{ symbol: "WOOD", qty: NaN }] },
          ],
          staking_details: [],
        },
        pools,
        prices
      )
    ).toThrow("Invalid worksite resource recipe");
  });
});
