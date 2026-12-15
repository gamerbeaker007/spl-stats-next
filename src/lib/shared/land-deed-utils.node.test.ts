import { describe, expect, it } from "vitest";
import { resolveLandWorksite } from "./land-deed-utils";

describe("resolveLandWorksite", () => {
  it("resolves known worksites by name", () => {
    expect(
      resolveLandWorksite({ worksiteType: "Ore Mine", resourceSymbol: null, landType: "natural" })
    ).toBe("Ore Mine");
  });

  it("keeps the API name of Land 2.0 structures without a local definition", () => {
    expect(
      resolveLandWorksite({
        worksiteType: "Ember Forge",
        resourceSymbol: null,
        landType: "magical",
      })
    ).toBe("Ember Forge");
  });

  it("resolves TAX through the land type", () => {
    expect(
      resolveLandWorksite({ worksiteType: "", resourceSymbol: "TAX", landType: "castle" })
    ).toBe("CASTLE");
  });

  it("returns null for an undeveloped plot", () => {
    expect(
      resolveLandWorksite({ worksiteType: "", resourceSymbol: null, landType: "natural" })
    ).toBeNull();
  });
});
