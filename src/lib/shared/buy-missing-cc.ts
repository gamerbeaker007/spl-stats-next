import { toCardFoilInt } from "@/lib/shared/card-utils";
import { getSetName } from "@/lib/shared/edition-utils";
import { getRarityId } from "@/lib/shared/rarity-utils";
import type {
  BuildPurchasePlanInput,
  BuildPurchasePlanOutput,
  BuyMissingCcListing,
  ListingSelection,
  UpgradeRequirements,
} from "@/types/buy-missing-cc";
import { CardDetail, CardFoil, CardRarity } from "@/types/card";
import type { SplPlayerCard } from "@/types/spl/card";
import type { SplSettings } from "@/types/spl/season";

export function getCardFirstPlayableLevel(combineRates: number[]): number {
  const firstLevelIndex = combineRates.findIndex((cc) => cc > 0);
  return firstLevelIndex >= 0 ? firstLevelIndex + 1 : 1;
}

export function calculateUpgradeRequirements(
  currentCc: number,
  targetLevel: number,
  combineRates: number[]
): UpgradeRequirements {
  if (combineRates.length === 0) {
    return { targetCc: 0, missingCc: 0 };
  }

  const firstPlayableLevel = getCardFirstPlayableLevel(combineRates);
  const safeLevel = Math.min(Math.max(firstPlayableLevel, targetLevel), combineRates.length);
  const targetCc = combineRates[safeLevel - 1] ?? 0;
  const missingCc = Math.max(0, targetCc - Math.max(0, currentCc));
  return { targetCc, missingCc };
}

export function calculateUpgradeCostEstimate(
  missingCc: number,
  pricePerBcx: number | null
): { usd: number } {
  if (missingCc <= 0 || !pricePerBcx || pricePerBcx <= 0) {
    return { usd: 0 };
  }

  return { usd: missingCc * pricePerBcx };
}

function normalizeFoilForRates(foil: CardFoil): CardFoil {
  return foil === "regular" ? foil : "gold";
}

function getLegacyBaseXp(
  settings: SplSettings,
  edition: number,
  foil: CardFoil,
  rarityIdx: number
): number {
  const normalizedFoil = normalizeFoilForRates(foil);
  const isAlphaEdition = edition === 0;

  if (normalizedFoil === "gold") {
    const goldArray = isAlphaEdition ? settings.gold_xp : settings.beta_gold_xp;
    return goldArray?.[rarityIdx] ?? 0;
  }

  const regularArray = isAlphaEdition ? settings.alpha_xp : settings.beta_xp;
  return regularArray?.[rarityIdx] ?? 0;
}

function buildLegacyGoldCombineRates(xpLevels: number[], baseXp: number): number[] {
  const firstGoldLevel = xpLevels.reduce((highestLevel, requiredXp, index) => {
    if (requiredXp <= baseXp) {
      return index + 2;
    }
    return highestLevel;
  }, 1);

  return Array.from({ length: xpLevels.length + 1 }, (_value, index) => {
    const level = index + 1;
    if (level < firstGoldLevel) return 0;
    if (level === 1) return 1;

    const requiredXp = xpLevels[level - 2] ?? 0;
    return Math.max(1, Math.ceil(requiredXp / baseXp));
  });
}

export function getCombineRatesForCard(
  settings: SplSettings,
  edition: number,
  foil: CardFoil,
  rarity: CardRarity,
  tier: number
): number[] | null {
  const rarityIdx = Math.max(0, Math.min(3, getRarityId(rarity)! - 1));

  // we only know "regular" and gold combine rates
  const normalizedFoil = normalizeFoilForRates(foil);

  // Promo (2), Reward (3), and Extras (17) cards are cross-era and must resolve
  // their actual combine source from the card tier (set primary edition id).
  let resolvedEdition = edition;
  if (edition === 2 || edition === 3 || edition === 17) {
    resolvedEdition = typeof tier === "number" && tier >= 0 ? tier : edition;
  }

  // Legacy exception: Halfling Alchemist (#237) & Mighty Dricken (#238) are Untamed
  // promos minted with tier=3, but they level up on legacy *beta* combine rates.
  // This is the ONLY place tier=3 maps to beta — for set identity/display/filtering
  // they are Untamed (see getCardSetName in edition-utils.ts).
  if (resolvedEdition === 3) resolvedEdition = 1;

  // Foundation-set editions (15, 16, Starlight 22, …) level on the capped
  // Foundation combine rates (max level 5 / 4 / 3 / 2).
  if (getSetName(resolvedEdition) === "foundation") {
    const table =
      normalizedFoil === "gold"
        ? settings.foundations_combine_rates_gold
        : settings.foundations_combine_rates;
    return table?.[rarityIdx] ?? null;
  }

  if (resolvedEdition >= 4) {
    const table = normalizedFoil === "gold" ? settings.combine_rates_gold : settings.combine_rates;
    return table?.[rarityIdx] ?? null;
  }

  if (resolvedEdition >= 0 && resolvedEdition <= 1) {
    const xpLevels = settings.xp_levels?.[rarityIdx] ?? [];
    const baseXp = getLegacyBaseXp(settings, resolvedEdition, normalizedFoil, rarityIdx);
    if (!baseXp || baseXp <= 0) return null;

    if (normalizedFoil === "gold") {
      return buildLegacyGoldCombineRates(xpLevels, baseXp);
    }

    return [1, ...xpLevels.map((xp) => Math.ceil(xp / baseXp) + 1)];
  }

  return null;
}

export interface OwnedCcBreakdown {
  total: number;
  delegated: number;
  listed: number;
}

/**
 * Breakdown of owned BCX into the total plus the portion that is currently
 * delegated out or listed on the marketplace. A single copy can be counted in
 * both `delegated` and `listed`; each sub-total is independent, so they may
 * overlap and are not expected to sum to `total`.
 */
export function computeOwnedCcBreakdown(
  cards: Array<Pick<CombineCardState, "bcx" | "delegatedTo" | "listed">>
): OwnedCcBreakdown {
  return cards.reduce<OwnedCcBreakdown>(
    (acc, card) => {
      const bcx = Math.max(0, card.bcx ?? 0);
      acc.total += bcx;
      if (card.delegatedTo) acc.delegated += bcx;
      if (card.listed) acc.listed += bcx;
      return acc;
    },
    { total: 0, delegated: 0, listed: 0 }
  );
}

export function getCardMaxLevel(combineRates: number[]): number {
  return combineRates.length;
}

export function getCardMaxCc(combineRates: number[]): number {
  return combineRates.at(-1) ?? 0;
}

export function selectCheapestListings(
  listings: BuyMissingCcListing[],
  requiredCc: number
): ListingSelection {
  if (requiredCc <= 0 || listings.length === 0) {
    return {
      selected: [],
      totalCc: 0,
      totalDec: 0,
      totalUsd: 0,
      exact: requiredCc === 0,
      fulfilled: requiredCc === 0,
    };
  }

  const sorted = listings
    .filter((listing) => listing.cc > 0)
    .sort((a, b) => {
      if (a.pricePerCcDec !== b.pricePerCcDec) return a.pricePerCcDec - b.pricePerCcDec;
      return a.priceDec - b.priceDec;
    });

  const maxListingCc = Math.max(...sorted.map((listing) => listing.cc), 0);
  if (maxListingCc <= 0) {
    return {
      selected: [],
      totalCc: 0,
      totalDec: 0,
      totalUsd: 0,
      exact: false,
      fulfilled: false,
    };
  }

  const maxCc = requiredCc + maxListingCc - 1;
  const best: Array<{ cost: number; indices: number[] } | null> = Array(maxCc + 1).fill(null);
  best[0] = { cost: 0, indices: [] };

  for (let i = 0; i < sorted.length; i += 1) {
    const listing = sorted[i];
    for (let cc = maxCc - listing.cc; cc >= 0; cc -= 1) {
      const prev = best[cc];
      if (!prev) continue;

      const nextCc = cc + listing.cc;
      const nextCost = prev.cost + listing.priceDec;
      const existing = best[nextCc];
      if (!existing || nextCost < existing.cost) {
        best[nextCc] = { cost: nextCost, indices: [...prev.indices, i] };
      }
    }
  }

  let chosenCc = -1;
  for (let cc = requiredCc; cc < best.length; cc += 1) {
    const candidate = best[cc];
    if (!candidate) continue;

    const chosen = chosenCc >= 0 ? best[chosenCc] : null;
    if (
      !chosen ||
      candidate.cost < chosen.cost ||
      (candidate.cost === chosen.cost && cc < chosenCc)
    ) {
      chosenCc = cc;
    }
  }

  const chosen = chosenCc >= 0 ? best[chosenCc] : null;
  if (!chosen) {
    return { selected: [], totalCc: 0, totalDec: 0, totalUsd: 0, exact: false, fulfilled: false };
  }

  const selected = chosen.indices.map((index) => sorted[index]);
  const totals = selected.reduce(
    (acc, row) => {
      acc.cc += row.cc;
      acc.dec += row.priceDec;
      acc.usd += row.priceUsd;
      return acc;
    },
    { cc: 0, dec: 0, usd: 0 }
  );

  return {
    selected,
    totalCc: totals.cc,
    totalDec: totals.dec,
    totalUsd: totals.usd,
    exact: totals.cc === requiredCc,
    fulfilled: totals.cc >= requiredCc,
  };
}

export function buildPurchasePlan(input: BuildPurchasePlanInput): BuildPurchasePlanOutput {
  const items = input.listings.map((row) => ({
    account: input.account,
    marketId: row.marketId,
    uid: row.uid,
    cardDetailId: row.cardDetailId,
    cardName: input.cardName,
    edition: row.edition,
    foil: row.foil,
    level: row.level,
    cc: row.cc,
    priceUsd: row.priceUsd,
    priceDec: row.priceDec,
    priceCredits: row.priceCredits,
    seller: row.seller,
  }));

  const totals = items.reduce(
    (acc, item) => {
      acc.cc += item.cc;
      acc.dec += item.priceDec;
      acc.usd += item.priceUsd;
      return acc;
    },
    { cc: 0, dec: 0, usd: 0 }
  );

  return { items, totals };
}

/**
 * Abilities gained when moving a card from `currentLevel` to `targetLevel`.
 * `abilities[level - 1]` is the cumulative ability list at that level.
 */
export function getNewAbilitiesAtLevel(
  abilities: string[][] | undefined,
  currentLevel: number,
  targetLevel: number
): string[] {
  const currentAbilities = new Set(abilities?.[Math.max(0, currentLevel - 1)] ?? []);
  const targetAbilities = abilities?.[Math.max(0, targetLevel - 1)] ?? [];
  return targetAbilities.filter((ability) => !currentAbilities.has(ability));
}

function compareByConsumePriority(a: CombineCardState, b: CombineCardState): number {
  const levelDelta = (a.level ?? 0) - (b.level ?? 0);
  if (levelDelta !== 0) return levelDelta;
  return (a.bcx ?? 0) - (b.bcx ?? 0);
}

function isLockedByRestrictions(card: CombineCardState): boolean {
  return Boolean(card.delegatedTo || card.onLand || card.listed || card.inSet);
}

function getBestEligibleWagonCard(cards: CombineCardState[]): CombineCardState | null {
  if (cards.length === 0) return null;

  return (
    [...cards].sort((a, b) => {
      const bcxDelta = (b.bcx ?? 0) - (a.bcx ?? 0);
      if (bcxDelta !== 0) return bcxDelta;
      return compareByConsumePriority(a, b);
    })[0] ?? null
  );
}

function buildCombinePools(cards: CombineCardState[]) {
  const baseCard = [...cards]
    .sort(compareByBasePriority)
    .find((entry) => Boolean(entry.uid) && (entry.bcx ?? 0) > 0 && !entry.inSet);

  if (!baseCard) {
    return {
      baseCard: null,
      baseOnWagon: false,
      walletCards: [] as CombineCardState[],
      wagonCandidates: [] as CombineCardState[],
      allowedWagonCard: null as CombineCardState | null,
    };
  }

  const baseOnWagon = Boolean(baseCard.onWagon);
  const baseUid = baseCard.uid;

  const walletCards = cards.filter((entry) => {
    if (!entry.uid || (entry.bcx ?? 0) <= 0) return false;
    if (entry.uid === baseUid) return false;
    if (entry.onWagon) return false;
    return !isLockedByRestrictions(entry);
  });

  const wagonCandidates = cards.filter((entry) => {
    if (!entry.uid || (entry.bcx ?? 0) <= 0) return false;
    if (entry.uid === baseUid) return false;
    if (!entry.onWagon) return false;
    return !isLockedByRestrictions(entry);
  });

  const allowedWagonCard = baseOnWagon ? null : getBestEligibleWagonCard(wagonCandidates);

  return {
    baseCard,
    baseOnWagon,
    walletCards,
    wagonCandidates,
    allowedWagonCard,
  };
}

/**
 * Pick the exact card copies to burn to reach `targetLevel`.
 *
 * The highest-priority copy (see {@link compareByBasePriority}) is the base and
 * is always kept; it stays usable even while on a wagon/delegated. Other copies
 * are only usable when freely available (not in a set, on a wagon, or delegated
 * out). Copies are added cheapest-first (lowest level, then lowest BCX) until the
 * required BCX is met. Returns `null` when the target cannot be reached with the
 * usable copies — the single source of truth for which UIDs a combine broadcasts.
 */
export function selectCardsToCombine(options: {
  combineRates: number[];
  targetLevel: number;
  cards: CombineCardState[];
}): { cardUids: string[]; totalBcx: number } | null {
  const { combineRates, targetLevel, cards } = options;

  const requiredBcx = combineRates[targetLevel - 1] ?? 0;
  if (requiredBcx <= 0) return null;

  const { baseCard, walletCards, allowedWagonCard } = buildCombinePools(cards);
  if (!baseCard) return null;

  const remainingWalletCards = [...walletCards].sort(compareByConsumePriority);

  const picked: CombineCardState[] = [baseCard];
  let totalBcx = baseCard.bcx ?? 0;

  for (const candidate of remainingWalletCards) {
    if (totalBcx >= requiredBcx) break;
    picked.push(candidate);
    totalBcx += candidate.bcx ?? 0;
  }

  if (totalBcx < requiredBcx && allowedWagonCard) {
    picked.push(allowedWagonCard);
    totalBcx += allowedWagonCard.bcx ?? 0;
  }

  if (totalBcx < requiredBcx) return null;

  return { cardUids: picked.map((card) => card.uid), totalBcx };
}

export type CombineDisabledReason =
  | "no-copies"
  | "max-level"
  | "not-enough-copies"
  | "in-set"
  | "on-wagon"
  | "delegated-out"
  | "on-land"
  | "listed";

export type CombineCardState = Pick<
  CardDetail,
  "uid" | "level" | "bcx" | "onWagon" | "onLand" | "inSet" | "listed" | "delegatedTo"
>;

export type ConfirmedCombine = { cardUids: string[]; totalBcx: number; targetLevel: number };

export function isCombineReflected(
  cards: Pick<CombineCardState, "uid" | "bcx" | "level">[],
  combine: ConfirmedCombine
): boolean {
  const combinedCards = cards.filter((card) => combine.cardUids.includes(card.uid));
  return (
    combinedCards.length === 1 &&
    combinedCards[0].bcx >= combine.totalBcx &&
    combinedCards[0].level >= combine.targetLevel
  );
}

export interface AccountCardContext {
  accountState: { highestLevel: number; highestCc: number; totalCc: number };
  combineCards: CombineCardState[];
}

/**
 * The account's own copies of one card target (detail + edition + foil) from its
 * `/cards/collection` response: highest level / CC, total CC, and combine state.
 */
export function buildAccountCardContext(
  account: string,
  collectionCards: SplPlayerCard[],
  cardDetailId: number,
  edition: number,
  foil: CardFoil
): AccountCardContext {
  const foilInt = toCardFoilInt(foil);
  const cards = collectionCards.filter(
    (card) =>
      card.player === account && // card should be owned
      card.card_detail_id === cardDetailId &&
      Number(card.edition) === edition &&
      Number(card.foil) === foilInt
  );

  const accountState = cards.reduce(
    (acc, card) => {
      const level = card.level ?? 0;
      const bcx = card.bcx ?? 0;
      acc.totalCc += bcx;

      if (level > acc.highestLevel) {
        acc.highestLevel = level;
        acc.highestCc = bcx;
      } else if (level === acc.highestLevel) {
        acc.highestCc = Math.max(acc.highestCc, bcx);
      }

      return acc;
    },
    { highestLevel: 0, highestCc: 0, totalCc: 0 }
  );

  const combineCards: CombineCardState[] = cards.map((card) => ({
    uid: card.uid,
    level: card.level,
    bcx: card.bcx,
    onWagon: card.wagon_uid !== null,
    onLand: card.stake_ref_uid !== null,
    inSet: card.set_id !== null,
    listed: card.market_listing_type !== null,
    delegatedTo: card.delegated_to,
  }));

  return { accountState, combineCards };
}

export interface CombineStatus {
  canCombine: boolean;
  canOpenDialog: boolean;
  disabledReason: CombineDisabledReason | null;
  currentLevel: number;
  targetLevel: number;
  nextLevel: number;
  maxReachableLevel: number;
  currentCc: number;
  nextLevelCcRequired: number;
  copiesNeeded: number;
  cardUids: string[];
  /**
   * Highest level reachable once wagon/delegation restrictions are applied.
   * `null` when the card cannot currently be combined (falls back to
   * `maxReachableLevel`, which ignores availability restrictions).
   */
  maxUsableLevel: number | null;
  onWagonCount: number;
  delegatedOutCount: number;
  onLandCount: number;
  listedCount: number;
  unavailableCount: number;
}

type CombineTooltipStatus = Pick<
  CombineStatus,
  | "canCombine"
  | "disabledReason"
  | "copiesNeeded"
  | "onWagonCount"
  | "delegatedOutCount"
  | "onLandCount"
  | "listedCount"
>;

export function getCombineTooltipText(options: {
  isLoading: boolean;
  combineStatus: CombineTooltipStatus | null;
}): string {
  const { isLoading, combineStatus } = options;

  if (isLoading) {
    return "Loading...";
  }

  if (combineStatus?.canCombine) {
    return "Combine cards";
  }

  const disabledReasonText = {
    "max-level": "Already at maximum level",
    "not-enough-copies": `Need ${combineStatus?.copiesNeeded ?? 0} more BCX to level up`,
    "in-set": "Some cards are part of a set",
    "on-wagon": `Too many cards on wagon (${combineStatus?.onWagonCount ?? 0} BCX blocked on wagons)`,
    "delegated-out": `Too many cards delegated out (${combineStatus?.delegatedOutCount ?? 0} BCX delegated)`,
    "on-land": `Too many cards on land (${combineStatus?.onLandCount ?? 0} BCX on land)`,
    listed: "One or more required cards are currently listed on the marketplace.",
    "no-copies": "No copies available to combine",
  };

  return (
    disabledReasonText[combineStatus?.disabledReason as keyof typeof disabledReasonText] ||
    "Cannot combine this card"
  );
}

/**
 * Combine ordering: the highest-level copy (tie-broken by highest BCX) is the
 * "base" card that all other copies merge into. Single source of truth used by
 * both combine validation and card selection so the two can never disagree.
 */
function compareByBasePriority(a: CombineCardState, b: CombineCardState): number {
  const levelDelta = (b.level ?? 0) - (a.level ?? 0);
  if (levelDelta !== 0) return levelDelta;
  return (b.bcx ?? 0) - (a.bcx ?? 0);
}

function buildCombineContext(allCards: CombineCardState[]) {
  const { baseCard, baseOnWagon, walletCards, allowedWagonCard } = buildCombinePools(allCards);
  const baseUid = baseCard?.uid;

  const totalWagonBcx = allCards.reduce((sum, card) => {
    if (!card.onWagon || card.uid === baseUid) return sum;
    return sum + Math.max(0, card.bcx ?? 0);
  }, 0);

  // One additional wagon card is allowed unless the base card is already on a wagon.
  const allowedWagonBcx = baseOnWagon ? 0 : Math.max(0, allowedWagonCard?.bcx ?? 0);
  const onWagonCount = Math.max(0, totalWagonBcx - allowedWagonBcx);

  const delegatedOutCount = allCards.reduce((sum, card) => {
    if (!card.delegatedTo || card.uid === baseUid) return sum;
    return sum + Math.max(0, card.bcx ?? 0);
  }, 0);

  const onLandCount = allCards.reduce((sum, card) => {
    if (!card.onLand || card.uid === baseUid) return sum;
    return sum + Math.max(0, card.bcx ?? 0);
  }, 0);

  const listedCount = allCards.reduce((sum, card) => {
    if (!card.listed || card.uid === baseUid) return sum;
    return sum + Math.max(0, card.bcx ?? 0);
  }, 0);

  const totalOwnedCcFromCards = allCards.reduce((sum, card) => sum + Math.max(0, card.bcx ?? 0), 0);
  const usableFromBase = Math.max(0, baseCard?.bcx ?? 0);
  const usableFromWallet = walletCards.reduce((sum, card) => sum + Math.max(0, card.bcx ?? 0), 0);
  const usableFromWagon = Math.max(0, allowedWagonCard?.bcx ?? 0);
  const unavailableCount = Math.max(
    0,
    totalOwnedCcFromCards - (usableFromBase + usableFromWallet + usableFromWagon)
  );

  return {
    cardUids: allCards.map((card) => card.uid),
    inSet: allCards.some((card) => card.inSet),
    onWagonCount,
    delegatedOutCount,
    onLandCount,
    listedCount,
    unavailableCount,
  };
}

/**
 * Single source of truth for combine validation.
 * - Without `targetLevel`, validates dialog/open + next-level combine.
 * - With `targetLevel`, validates that specific target level.
 */
export function checkCombineStatus(options: {
  combineRates: number[];
  currentLevel: number;
  totalOwnedCc: number;
  allCards: CombineCardState[];
  targetLevel?: number;
}): CombineStatus {
  const { combineRates, currentLevel, totalOwnedCc, allCards, targetLevel } = options;
  const maxLevel = getCardMaxLevel(combineRates);
  const {
    cardUids,
    inSet,
    onWagonCount,
    delegatedOutCount,
    onLandCount,
    listedCount,
    unavailableCount,
  } = buildCombineContext(allCards);

  const nextLevel = Math.min(currentLevel + 1, maxLevel);
  const desiredTargetLevel = targetLevel ?? nextLevel;
  const safeTargetLevel = Math.min(Math.max(nextLevel, desiredTargetLevel), maxLevel);

  // The highest-level card (base) is exempt — it stays usable even on a wagon.
  const usableCCAfterWagon = Math.max(0, totalOwnedCc - onWagonCount);
  const usableCCAfterDelegation = Math.max(0, usableCCAfterWagon - delegatedOutCount);
  const usableCCAfterLand = Math.max(0, usableCCAfterDelegation - onLandCount);
  const usableCCAfterListed = Math.max(0, usableCCAfterLand - listedCount);
  const usableCC = Math.max(0, totalOwnedCc - unavailableCount);

  let maxLevelReachable = currentLevel;
  let maxLevelReachableDueToAvailability = currentLevel;

  for (let level = currentLevel + 1; level <= maxLevel; level += 1) {
    const requiredCc = combineRates[level - 1] ?? 0;
    if (totalOwnedCc >= requiredCc) {
      maxLevelReachable = level;
    } else {
      break;
    }

    if (usableCC >= requiredCc) {
      maxLevelReachableDueToAvailability = level;
    } else {
      break;
    }
  }

  const canOpenDialog = currentLevel < maxLevel && maxLevelReachable > currentLevel && usableCC > 0;
  const targetLevelCcRequired = combineRates[safeTargetLevel - 1] ?? 0;
  const nextLevelCcRequired = combineRates[nextLevel - 1] ?? 0;

  // Fields shared by every outcome. Each branch below only overrides the few
  // fields that actually differ (the discriminant + copies/currentCc).
  const base = {
    canOpenDialog,
    currentLevel,
    targetLevel: safeTargetLevel,
    nextLevel,
    maxReachableLevel: maxLevelReachable,
    nextLevelCcRequired,
    cardUids,
    maxUsableLevel: null as number | null,
    onWagonCount,
    delegatedOutCount,
    onLandCount,
    listedCount,
    unavailableCount,
  };

  if (currentLevel >= maxLevel) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "max-level",
      currentCc: totalOwnedCc,
      copiesNeeded: 0,
    };
  }

  if (totalOwnedCc <= 0) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "no-copies",
      currentCc: totalOwnedCc,
      copiesNeeded: targetLevelCcRequired - totalOwnedCc,
    };
  }

  if (totalOwnedCc < targetLevelCcRequired) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "not-enough-copies",
      currentCc: totalOwnedCc,
      copiesNeeded: targetLevelCcRequired - totalOwnedCc,
    };
  }

  if (inSet) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "in-set",
      currentCc: totalOwnedCc,
      copiesNeeded: 0,
    };
  }

  if (usableCCAfterWagon < targetLevelCcRequired) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "on-wagon",
      currentCc: usableCC,
      copiesNeeded: targetLevelCcRequired - usableCCAfterWagon,
    };
  }

  if (usableCCAfterDelegation < targetLevelCcRequired) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "delegated-out",
      currentCc: usableCC,
      copiesNeeded: targetLevelCcRequired - usableCC,
    };
  }

  if (usableCCAfterLand < targetLevelCcRequired) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "on-land",
      currentCc: usableCC,
      copiesNeeded: targetLevelCcRequired - usableCC,
    };
  }

  if (usableCCAfterListed < targetLevelCcRequired) {
    return {
      ...base,
      canCombine: false,
      disabledReason: "listed",
      currentCc: usableCC,
      copiesNeeded: targetLevelCcRequired - usableCC,
    };
  }

  return {
    ...base,
    canCombine: true,
    disabledReason: null,
    currentCc: usableCC,
    copiesNeeded: 0,
    maxUsableLevel: maxLevelReachableDueToAvailability,
  };
}

/**
 * Get all levels that can currently be reached by combine validation rules.
 */
export function getCombinableLevels(options: {
  combineRates: number[];
  currentLevel: number;
  totalOwnedCc: number;
  allCards: CombineCardState[];
}): number[] {
  const { combineRates, currentLevel, totalOwnedCc, allCards } = options;
  const status = checkCombineStatus({ combineRates, currentLevel, totalOwnedCc, allCards });
  if (!status.canOpenDialog) return [];

  const maxReachableNow = status.maxUsableLevel ?? status.maxReachableLevel;

  const levels: number[] = [];
  for (let level = currentLevel + 1; level <= maxReachableNow; level += 1) {
    levels.push(level);
  }

  return levels;
}
