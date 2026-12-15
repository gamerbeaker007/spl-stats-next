import type { VapiDeed } from "@/lib/backend/api/spl/vapi-spl";
import { describe, expect, it, vi } from "vitest";
import { computeDeedValues } from "./portfolio-data";

vi.mock("@/lib/backend/log/logger.server", () => ({
  default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function deed(overrides: Partial<VapiDeed>): VapiDeed {
  return {
    uid: "d",
    player: "p",
    rarity: "mythic",
    plot_status: "kingdom",
    magic_type: "",
    deed_type: "Tundra",
    listing_price: null,
    status: "",
    ...overrides,
  };
}

describe("computeDeedValues — keeps and castles", () => {
  it("prices keeps and castles by structure_type", () => {
    const owned = [deed({ structure_type: "KEEP" }), deed({ structure_type: "CASTLE" })];
    const market = [
      deed({ structure_type: "KEEP", listing_price: 800 }),
      deed({ rarity: "common", plot_status: "natural", structure_type: "", listing_price: 5 }),
    ];
    const result = computeDeedValues(owned, market);
    // Keep: cheapest listed keep. Castle: none listed → default 5000. Never the 5$ common plot.
    expect(result.deedsValue).toBe(800 + 5000);
    expect(result.deedDetails).toHaveLength(2);
  });

  it("uses the keep/castle fields when no structure is named", () => {
    const owned = [deed({ castle: 12 })];
    expect(computeDeedValues(owned, []).deedsValue).toBe(5000);
  });
});
