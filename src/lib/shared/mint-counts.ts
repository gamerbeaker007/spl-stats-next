import type { MintHistoryResponse } from "@/types/jackpot-prizes/shared";

/** `mint_tx` of Reckoning draw prizes that are pre-created before a player wins them. */
const RECKONING_DRAW_MINT_TX = "reckoning_draw_foil_mint";

export interface FoilMintCount {
  minted: number;
  total: number;
}

/**
 * Minted / total for one card foil: SPL's `total_minted` (unminted slots are `FAKE_UID_*`
 * and already excluded; the `mints` list can miss minted cards, so don't count it), minus
 * Reckoning draw prizes that were created before anyone won them.
 */
export function countFoilMints(history: MintHistoryResponse): FoilMintCount {
  const unclaimedDrawMints = history.mints.filter(
    (mint) => mint.mint_tx === RECKONING_DRAW_MINT_TX && !mint.mint_player
  ).length;
  return {
    minted: Math.max(history.total_minted - unclaimedDrawMints, 0),
    total: history.total,
  };
}
