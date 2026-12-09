// Shared types for card-related data across different pages

export interface FoilStats {
  foil: number;
  minted: number;
  total: number;
}

export interface CardPrizeData {
  card_detail_id: number;
  total_minted: number;
  total: number;
  foils: FoilStats[];
}

export interface CardStats {
  mana: number[];
  attack: number[];
  ranged: number[];
  magic: number[];
  armor: number[];
  health: number[];
  speed: number[];
  abilities: string[][];
}

export interface MintHistoryItem {
  uid: string;
  mint: string;
  /** null for an unminted slot (`FAKE_UID_*`), "" for an unassigned Reckoning draw mint. */
  mint_player: string | null;
  mint_tx?: string | null;
}

export interface MintHistoryResponse {
  total: number;
  total_minted: number;
  mints: MintHistoryItem[];
}

export interface MintHistoryByDateItem {
  uid: string;
  card_detail_id: number;
  xp: number;
  gold: boolean;
  mint: string;
  mint_player: string | null;
  mint_date: string | null;
  mint_block: number | null;
  mint_tx: string | null;
  guild_name: string | null;
  player_avatar: string | null;
}

export interface MintHistoryByDateResponse {
  mints: MintHistoryByDateItem[];
}

export interface RecentWinner extends MintHistoryByDateItem {
  foil: number;
}
