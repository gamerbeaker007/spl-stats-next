import type {
  LandNetDecResourceRow,
  LandNetDecSummary,
  LandPlayerDeedsRaw,
} from "@/types/land/landNetDec";

export const LAND_PRODUCTION_TAX_RATE = 0.1;

export interface LandPoolPrice {
  token_symbol: string;
  resource_quantity: number | string;
  dec_quantity?: number | string;
  dec_price: number;
}

export interface LandTokenPrices {
  dec: number;
  sps: number;
}

function num(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Conservative ore harvest split, interpolated from the 0 and 100k base PP ranges. */
function oreSplit(basePp: number): Record<string, number> {
  const t = Math.min(1, Math.max(0, basePp / 100_000));
  return {
    IRON: 0.9 - 0.2 * t,
    TIN: 0.1 + 0.11 * t,
    COPPER: 0.05 * t,
    RHODIUM: 0.03 * t,
    VANADIUM: 0.01 * t,
  };
}

export function calculateLandNetDec(
  deeds: LandPlayerDeedsRaw,
  pools: LandPoolPrice[],
  tokenPrices: LandTokenPrices
): LandNetDecSummary {
  const prices = new Map<string, number>([["RESEARCH", 0]]);
  if (
    Number.isFinite(tokenPrices.sps) &&
    tokenPrices.sps > 0 &&
    Number.isFinite(tokenPrices.dec) &&
    tokenPrices.dec > 0
  ) {
    prices.set("SPS", tokenPrices.sps / tokenPrices.dec);
  }
  for (const pool of pools) {
    if (
      Number(pool.resource_quantity) > 0 &&
      Number(pool.dec_quantity) > 0 &&
      Number.isFinite(pool.dec_price) &&
      pool.dec_price > 0
    ) {
      prices.set(pool.token_symbol.toUpperCase(), 1 / pool.dec_price);
    }
  }

  const stakingByDeed = new Map((deeds.staking_details ?? []).map((s) => [s.deed_uid, s]));
  const structuresByDeed = new Map((deeds.deeds ?? []).map((d) => [d.deed_uid, d.structure_type]));
  const produced = new Map<string, number>();
  const consumed = new Map<string, number>();
  const add = (map: Map<string, number>, resource: string, amount: number) => {
    if (amount > 0) map.set(resource, (map.get(resource) ?? 0) + amount);
  };

  let worksiteCount = 0;
  for (const ws of deeds.worksite_details ?? []) {
    const resource = ws.token_symbol?.toUpperCase();
    if (!resource) continue;
    worksiteCount += 1;
    const rewards = num(ws.rewards_per_hour);

    if (resource === "TAX") {
      add(produced, "TRIFOIL", rewards);
      continue;
    }

    const staking = stakingByDeed.get(ws.deed_uid);
    const basePp = num(staking?.total_base_pp_after_cap);
    const efficiency = num(ws.site_efficiency);
    const isOreMine =
      (resource === "IRON" || resource === "ORE") &&
      (ws.worksite_type === "Ore Mine" || structuresByDeed.get(ws.deed_uid) === "Ore Mine");
    const shares = isOreMine
      ? ws.is_construction
        ? { IRON: 1 }
        : oreSplit(basePp)
      : { [resource]: 1 };
    for (const [symbol, share] of Object.entries(shares)) {
      add(produced, symbol, rewards * share * (1 - LAND_PRODUCTION_TAX_RATE));
    }

    const rationing = num(staking?.grain_food_discount);
    const liteRationing = num(staking?.lite_food_discount);
    const discount = rationing + (liteRationing < 0 && basePp <= 20_000 ? liteRationing : 0);
    const grain = ws.grain_req_per_hour ?? basePp * 0.01 * efficiency * (1 + discount);
    add(consumed, "GRAIN", num(grain));

    if (ws.is_construction || ws.resource_recipe == null) continue;
    if (
      !Array.isArray(ws.resource_recipe) ||
      !ws.resource_recipe.every(
        (item) =>
          item != null &&
          typeof item.symbol === "string" &&
          typeof item.qty === "number" &&
          Number.isFinite(item.qty)
      )
    ) {
      throw new Error("Invalid worksite resource recipe");
    }
    for (const item of ws.resource_recipe) {
      add(consumed, item.symbol.toUpperCase(), basePp * item.qty * efficiency);
    }
  }

  const resources = Array.from(new Set([...produced.keys(), ...consumed.keys()])).sort();
  const unpricedResources: string[] = [];
  const rows: LandNetDecResourceRow[] = resources.map((resource) => {
    const producedPerHour = produced.get(resource) ?? 0;
    const consumedPerHour = consumed.get(resource) ?? 0;
    const priceDec = prices.get(resource) ?? null;
    if (priceDec === null && producedPerHour !== consumedPerHour) unpricedResources.push(resource);
    const netDecPerHour = priceDec === null ? null : (producedPerHour - consumedPerHour) * priceDec;
    return { resource, producedPerHour, consumedPerHour, priceDec, netDecPerHour };
  });

  return {
    rows,
    netDecPerHour: unpricedResources.length
      ? null
      : rows.reduce((sum, row) => sum + (row.netDecPerHour ?? 0), 0),
    worksiteCount,
    unpricedResources,
  };
}
