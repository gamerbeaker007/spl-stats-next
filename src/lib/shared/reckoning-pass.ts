import type { SplReckoningPassDetails } from "@/types/spl/draws";

/** A Reckoning Fortune Pass covers 52 weekly draws. */
export const RECKONING_PASS_WEEKS = 52;

export const RECKONING_PASS_TIERS = [1, 2, 3] as const;

/** Ranked energy regenerates up to this while a Tier III pass is active this week. */
export const RECKONING_TIER_3_ENERGY_CAP = 75;
export type ReckoningPassTier = (typeof RECKONING_PASS_TIERS)[number];

export interface ReckoningPassTierCount {
  tier: ReckoningPassTier;
  /** Remaining weeks at this tier, the current week included. */
  weeks: number;
  prepaid: boolean;
}

export interface ReckoningPassSummary {
  week: number;
  /** Tier active this week, or null when the current week has no pass. */
  currentTier: ReckoningPassTier | null;
  /** Highest prepaid (presale) tier, or null when nothing was prepaid. */
  prepaidTier: ReckoningPassTier | null;
  tiers: ReckoningPassTierCount[];
  totalWeeks: number;
}

function toTier(value: number | null | undefined): ReckoningPassTier | null {
  return value === 1 || value === 2 || value === 3 ? value : null;
}

/**
 * Remaining Reckoning pass weeks per tier, as the game shows them ("TIER II 2/52").
 *
 * - The current week counts at `tier`.
 * - `tier_N` are future weeks bought or upgraded to tier N (the current week excluded).
 * - A prepaid tier covers every remaining week, so its count is whatever the other
 *   tiers didn't take: upgrades move weeks to a higher tier, the total stays the same.
 */
export function summarizeReckoningPass(details: SplReckoningPassDetails): ReckoningPassSummary {
  const week = Math.min(Math.max(details.week, 1), RECKONING_PASS_WEEKS);
  const currentTier = toTier(details.tier);
  const prepaid: Record<ReckoningPassTier, boolean> = {
    1: details.prepay_tier_1,
    2: details.prepay_tier_2,
    3: details.prepay_tier_3,
  };
  const prepaidTier = [...RECKONING_PASS_TIERS].reverse().find((tier) => prepaid[tier]) ?? null;

  const weeks: Record<ReckoningPassTier, number> = {
    1: details.tier_1 ?? 0,
    2: details.tier_2 ?? 0,
    3: details.tier_3 ?? 0,
  };
  if (currentTier) weeks[currentTier] += 1;

  if (prepaidTier) {
    const remaining = RECKONING_PASS_WEEKS - week + 1;
    const others = RECKONING_PASS_TIERS.filter((tier) => tier !== prepaidTier).reduce(
      (sum, tier) => sum + weeks[tier],
      0
    );
    weeks[prepaidTier] = Math.max(remaining - others, 0);
  }

  return {
    week,
    currentTier,
    prepaidTier,
    tiers: RECKONING_PASS_TIERS.map((tier) => ({
      tier,
      weeks: weeks[tier],
      prepaid: prepaid[tier],
    })),
    totalWeeks: RECKONING_PASS_WEEKS,
  };
}

const ROMAN: Record<ReckoningPassTier, string> = { 1: "I", 2: "II", 3: "III" };

export function reckoningTierLabel(tier: ReckoningPassTier): string {
  return `Tier ${ROMAN[tier]}`;
}
