export type SplRankedDraw = {
  id: number;
  end_date: string;
  total_entries: number;
  player_entries: number;
  player_has_pass: boolean;
};

/** One Reckoning Fortune Pass row of `/reckoning_draws/status` `remaining_pass_details`. */
export type SplReckoningPassDetails = {
  player: string;
  /** Current pass week, 1-based (of `RECKONING_PASS_WEEKS`). */
  week: number;
  /** Tier active for the current week (0/null when no pass this week). */
  tier: number | null;
  prepay_tier_1: boolean;
  prepay_tier_2: boolean;
  prepay_tier_3: boolean;
  /** Future (non-current) weeks bought or upgraded to this tier outside the presale. */
  tier_1: number;
  tier_2: number;
  tier_3: number;
  dec_escrow: number;
  credit_escrow: number;
};

/** `/reckoning_draws/status` — successor of `/ranked_draws/status` (same draw fields). */
export type SplReckoningDrawStatus = {
  current_ranked_draw: SplRankedDraw | null;
  first_unclaimed_ranked_draw: SplRankedDraw | null;
  remaining_pass_details: SplReckoningPassDetails[];
  first_unclaimed_longshot_draw: { id: number } | null;
};

export type SplFrontierDrawStatus = {
  current_frontier_draw: {
    id: number;
    end_date: string;
    total_entries: number;
    player_entries: number;
  };
  first_unclaimed_frontier_draw: null | {
    id: number;
    end_date: string;
    total_entries: number;
    player_entries: number;
  };
};

export interface SplFortuneVerificationData {
  trx_id: string;
  block_id: string;
  block_num: number;
  block_time: Date;
  prev_block_id: string;
}

export interface SplFortuneDraw {
  id: number;
  end_date: Date;
  total_entries: number;
  player_entries: number;
  verification_data: SplFortuneVerificationData;
  draw_number: number;
}

export interface SplCompleteFortuneDraws {
  draws: SplFortuneDraw[];
}

export interface SplFortuneEntry {
  player: string;
  entries: number;
  last_update_date: Date;
}

export interface SplAvailablePrize {
  card_detail_id: number;
  card_edition: number;
  card_foil: number;
  card_mint: string;
  card_tier: number;
  card_uid: string;
  card_xp: number;
}
