/**
 * Shapes for the dashboard "Land net DEC" estimate.
 *
 * Raw shapes mirror the subset of `GET vapi.splinterlands.com/land/deeds?player=…`
 * the calculation reads; the response carries many more fields.
 */

export interface LandRecipeItemRaw {
  symbol: string;
  qty: number;
}

/** One row of `worksite_details` (one per developed deed). */
export interface LandWorksiteDetailRaw {
  deed_uid: string;
  /** Produced resource, including `TAX` for a Keep/Castle. */
  token_symbol: string | null;
  worksite_type?: string | null;
  is_construction?: boolean | null;
  /** Gross production per hour, before the region tax. */
  rewards_per_hour?: number | null;
  /** Grain consumed per hour, food discounts already applied by SPL. */
  grain_req_per_hour?: number | null;
  site_efficiency?: number | null;
  /** Extra resources consumed per base PP per hour. */
  resource_recipe?: LandRecipeItemRaw[] | null;
}

/** One row of `staking_details` (one per deed). */
export interface LandStakingDetailRaw {
  deed_uid: string;
  total_base_pp_after_cap?: number | null;
  grain_food_discount?: number | null;
  lite_food_discount?: number | null;
}

export interface LandPlayerDeedsRaw {
  deeds?: Array<{ deed_uid: string; structure_type?: string | null }>;
  worksite_details: LandWorksiteDetailRaw[];
  staking_details: LandStakingDetailRaw[];
}

export interface LandNetDecResourceRow {
  resource: string;
  /** Produced per hour after the region tax. */
  producedPerHour: number;
  consumedPerHour: number;
  /** DEC per unit, `null` when unpriced. */
  priceDec: number | null;
  /** `(produced − consumed) × price`; null when unpriced. */
  netDecPerHour: number | null;
}

export interface LandNetDecSummary {
  rows: LandNetDecResourceRow[];
  netDecPerHour: number | null;
  /** Worksites counted, including Keeps and Castles. */
  worksiteCount: number;
  /** Net resources without a price. */
  unpricedResources: string[];
}
