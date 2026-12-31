import { splRetryConfig } from "@/lib/backend/api/spl/spl-retry";
import logger from "@/lib/backend/log/logger.server";
import { SPL_API, SPL_PRICES_API, SPL_PRICES_BASE_URL } from "@/lib/shared/config/spl-endpoints";
import { splApiConfig } from "@/lib/shared/config/splApiConfig";
import { normalizeTransactionLookup } from "@/lib/shared/trx-lookup-parser";
import { PackJackpotCard } from "@/types/jackpot-prizes/packJackpot";
import { RankedDrawsPrizeCard } from "@/types/jackpot-prizes/rankedDraws";
import { MintHistoryByDateItem, MintHistoryResponse } from "@/types/jackpot-prizes/shared";
import { SplTransactionLookupResponse } from "@/types/purchase/purchase-plan";
import { SplLoginResponse } from "@/types/spl/auth";
import { SplBalance } from "@/types/spl/balances";
import { SplBattleResult } from "@/types/spl/battle";
import { SplCardCollection } from "@/types/spl/card";
import { SplCardDetail } from "@/types/spl/cardDetails";
import { SplPlayerDetails } from "@/types/spl/details";
import {
  SplAvailablePrize,
  SplCompleteFortuneDraws,
  SplFortuneDraw,
  SplFortuneEntry,
} from "@/types/spl/draws";
import { SplFormats, SplLeaderboardPlayer, SplLeaderboardResponse } from "@/types/spl/leaderboard";
import { SplCardListingPriceEntry } from "@/types/spl/market";
import type { SplMetricEntry } from "@/types/spl/metrics";
import { SplSeasonInfo, SplSettings } from "@/types/spl/season";
import axios from "axios";
import * as rax from "retry-axios";

const SPL_BASE_URL = `${splApiConfig.publicBaseUrl}/`;

// Allow self-hosters to set their own User-Agent via SPL_USER_AGENT.
// The fallback is intentionally generic so forgotten configs don't masquerade as spl-stats.com.
const SPL_USER_AGENT = process.env.SPL_USER_AGENT ?? "spl-stats-instance/1.0";

const splBaseClient = axios.create({
  baseURL: SPL_BASE_URL,
  timeout: 60000,
  headers: {
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "User-Agent": SPL_USER_AGENT,
  },
});

rax.attach(splBaseClient);
splBaseClient.defaults.raxConfig = splRetryConfig();

/**
 * Login to Splinterlands using Hive Keychain signature
 * @param username - Splinterlands username
 * @param timestamp - Unix timestamp in milliseconds
 * @param signature - Signature from Hive Keychain
 * @param retry - `false` when a user is waiting: fail within 15 s instead of retrying for minutes
 * @returns Login response with token and JWT
 */
export async function splLogin(
  username: string,
  timestamp: number,
  signature: string,
  { retry = true }: { retry?: boolean } = {}
): Promise<SplLoginResponse> {
  const url = SPL_API.LOGIN;

  logger.info(`splLogin called for user: ${username}`);
  const body = {
    name: username,
    ts: timestamp,
    sig: signature,
  };

  try {
    const response = await splBaseClient.post(url, body, {
      maxRedirects: 0,
      ...(retry ? {} : { timeout: 15_000 }),
      raxConfig: {
        ...splRetryConfig(),
        httpMethodsToRetry: ["POST"],
        ...(retry ? {} : { retry: 0, noResponseRetries: 0 }),
      },
    });

    if (response.status === 200 && response.data) {
      if (response.data.error) {
        throw new Error(response.data.error);
      }
      const result = response.data as SplLoginResponse;
      // Always log what SPL actually returned vs what was requested.
      // SPL resolves identity from the signing key — the returned name may differ
      // from the requested name when accounts share a Hive posting key.
      if (result.name?.toLowerCase() !== username.toLowerCase()) {
        logger.warn(
          `splLogin: requested '${username}' but SPL returned name='${result.name}' — token belongs to '${result.name}'`
        );
      } else {
        logger.info(
          `splLogin: SPL confirmed identity '${result.name}' for requested '${username}'`
        );
      }
      return result;
    } else {
      throw new Error("Login request failed");
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data;
      if (errorData && typeof errorData === "object" && "error" in errorData) {
        throw new Error(errorData.error as string);
      }
      throw new Error(error.message || "Network error occurred");
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Season & Settings
// ---------------------------------------------------------------------------

/** Fetch the current active season from /settings. */
export async function fetchSettings(): Promise<SplSettings> {
  try {
    const res = await splBaseClient.get(SPL_API.SETTINGS);
    return res.data as SplSettings;
  } catch (error) {
    logger.error(
      `Failed to fetch settings: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/** Fetch season info by id from /season?id=N. */
export async function fetchSeason(seasonId: number): Promise<SplSeasonInfo> {
  try {
    const res = await splBaseClient.get(SPL_API.SEASON, { params: { id: seasonId } });
    return res.data as SplSeasonInfo;
  } catch (error) {
    logger.error(
      `Failed to fetch season ${seasonId}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Metrics (public — no token required)
// ---------------------------------------------------------------------------

/**
 * Fetch all available game-wide metrics from /transactions/metrics.
 * Returns a flat array of { metric, values[] } entries, cached for 1 day.
 */
export async function fetchSplMetrics(): Promise<SplMetricEntry[]> {
  try {
    const res = await splBaseClient.get(SPL_API.METRICS);
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplMetricEntry[];
  } catch (error) {
    logger.error(
      `Failed to fetch SPL metrics: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Player Details
// ---------------------------------------------------------------------------

/** Fetch full player details (includes season, guild, league info) from /players/details. */
export async function fetchPlayerDetails(username: string): Promise<SplPlayerDetails> {
  try {
    const res = await splBaseClient.get(SPL_API.PLAYER_DETAILS, {
      params: { name: username, season_details: true, format: "all" },
    });
    return res.data as SplPlayerDetails;
  } catch (error) {
    logger.error(
      `Failed to fetch player details for ${username}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Leaderboard (public — no token required)
// ---------------------------------------------------------------------------

/**
 * Fetch the player's leaderboard entry for a given season and format. Returns null if not ranked.
 * Since season 192 the API answers with `{ error: "Please include a valid bracket for <format>." }`
 * (instead of a `{ player: username }` stub) when the player did not play that format — treated as null.
 */
export async function fetchLeaderboardWithPlayer(
  username: string,
  season: number,
  format: SplFormats
): Promise<SplLeaderboardPlayer | null> {
  try {
    const res = await splBaseClient.get(SPL_API.PLAYER_LEADERBOARD_WITH_PLAYER, {
      params: { season, format, username },
    });
    const data = res.data as SplLeaderboardResponse & { error?: string };
    if (data?.error) {
      logger.info(`No leaderboard entry for ${username}/${format}/season${season}: ${data.error}`);
      return null;
    }
    return data?.player ?? null;
  } catch (error) {
    // Same "no bracket" response, but delivered with a 4xx status
    const errorData = axios.isAxiosError(error) ? error.response?.data : undefined;
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (
      status != null &&
      status >= 400 &&
      status < 500 &&
      typeof errorData?.error === "string" &&
      errorData.error.includes("valid bracket")
    ) {
      logger.info(
        `No leaderboard entry for ${username}/${format}/season${season}: ${errorData.error}`
      );
      return null;
    }
    logger.error(
      `Failed to fetch leaderboard ${username}/${format}/season${season}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Player Balances (public — no token required)
// ---------------------------------------------------------------------------

/** Fetch all balances for a player from /players/balances. */
export async function fetchPlayerBalances(username: string): Promise<SplBalance[]> {
  try {
    const res = await splBaseClient.get(SPL_API.PLAYER_BALANCES, { params: { username } });
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplBalance[];
  } catch (error) {
    logger.error(
      `Failed to fetch player balances for ${username}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Cards (public — no token required)
// ---------------------------------------------------------------------------

/** Fetch a player's card collection from /cards/collection/<username>. */
export async function fetchCardCollection(username: string): Promise<SplCardCollection> {
  try {
    const res = await splBaseClient.get(SPL_API.CARDS_COLLECTION(username));
    if (!res.data) throw new Error("Invalid response from Splinterlands API");
    return res.data as SplCardCollection;
  } catch (error) {
    logger.error(
      `Failed to fetch card collection for ${username}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/** Fetch all card details from /cards/get_details. */
export async function fetchCardDetails(): Promise<SplCardDetail[]> {
  try {
    const res = await splBaseClient.get(SPL_API.CARD_DETAILS);
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplCardDetail[];
  } catch (error) {
    logger.error(
      `Failed to fetch card details: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Battle result (public, no auth)
// ---------------------------------------------------------------------------

/**
 * Fetch the full result of a single battle by its battle_queue_id_1.
 * Public API — no auth token required.
 */
export async function fetchBattleResult(battleId: string): Promise<SplBattleResult> {
  const res = await splBaseClient.get<SplBattleResult>(SPL_API.BATTLE_RESULT, {
    params: { id: battleId },
  });
  return res.data;
}

// ---------------------------------------------------------------------------
// Season Rewards (public — no token required)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Market (public — no token required)
// ---------------------------------------------------------------------------

/** Fetch grouped market listing prices from /market/for_sale_grouped. */
export async function fetchMarketForSaleGrouped(): Promise<SplCardListingPriceEntry[]> {
  try {
    const res = await splBaseClient.get(SPL_API.MARKET_FOR_SALE_GROUPED);
    if (!res.data) throw new Error("Invalid response from Splinterlands API");
    return res.data as SplCardListingPriceEntry[];
  } catch (error) {
    logger.error(
      `Failed to fetch listing prices: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/**
 * Fetch pack jackpot overview from Splinterlands API
 */
export async function fetchPackJackpotOverview(edition: number = 14): Promise<PackJackpotCard[]> {
  const isStarlight = edition === 22;
  const url = isStarlight ? SPL_API.STARLIGHT_PRIZE_OVERVIEW : SPL_API.PACK_JACKPOT_OVERVIEW;
  console.info(
    `Fetching ${isStarlight ? "starlight prize overview" : "pack jackpot overview"} for edition ${edition}`
  );

  try {
    const res = await splBaseClient.get(url, isStarlight ? undefined : { params: { edition } });
    const data = res.data;

    // Handle API-level error even if HTTP status is 200
    if (!data || !Array.isArray(data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }

    console.info(`Fetched ${data.length} jackpot cards for edition ${edition}`);

    return data as PackJackpotCard[];
  } catch (error) {
    console.error(
      `Failed to fetch pack jackpot overview: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/** Fetch mint history for a specific card and foil type. */
export async function fetchMintHistory(
  foil: number,
  cardDetailId: number
): Promise<MintHistoryResponse> {
  try {
    const res = await splBaseClient.get(SPL_API.MINT_HISTORY, {
      params: { foil, card_detail_id: cardDetailId },
    });
    const data = res.data;
    if (!data || typeof data !== "object") {
      throw new Error("Invalid response from Splinterlands API: expected object");
    }
    return data as MintHistoryResponse;
  } catch (error) {
    console.error(
      `Failed to fetch mint history for foil ${foil}, card ${cardDetailId}: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw error;
  }
}

/** Fetch recent mint winners for a foil type, sorted by date. */
export async function fetchMintHistoryByDate(
  foil: number,
  edition: number = 14
): Promise<MintHistoryByDateItem[]> {
  try {
    const res = await splBaseClient.get(SPL_API.MINT_HISTORY, {
      params: { foil, by_date: true, by_date_edition: edition },
    });
    const data = res.data;
    if (!data || typeof data !== "object") {
      throw new Error("Invalid response from Splinterlands API: expected object");
    }
    if (!Array.isArray(data.mints)) {
      throw new Error(
        `Invalid response from Splinterlands API: expected mints array for foil ${foil}, edition ${edition}`
      );
    }
    return data.mints as MintHistoryByDateItem[];
  } catch (error) {
    console.error(
      `Failed to fetch mint history by date for foil ${foil}, edition ${edition}: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
    throw error;
  }
}

/**
 * Fetch ranked draws prize overview from Splinterlands API
 */
export async function fetchRankedDrawsPrizeOverview(): Promise<RankedDrawsPrizeCard[]> {
  const url = SPL_API.RANKED_DRAWS_PRIZE_OVERVIEW;
  console.info("Fetching ranked draws prize overview");

  try {
    const res = await splBaseClient.get(url);
    const data = res.data;

    // Handle API-level error even if HTTP status is 200
    if (!data || !Array.isArray(data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }

    console.info(`Fetched ${data.length} ranked draws prize cards`);

    return data as RankedDrawsPrizeCard[];
  } catch (error) {
    console.error(
      `Failed to fetch ranked draws prize overview: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/**
 * Fetch ranked draws prize overview from Splinterlands API
 */
export async function fetchFrontierDrawsPrizeOverview(): Promise<RankedDrawsPrizeCard[]> {
  const url = SPL_API.FRONTIER_DRAWS_PRIZE_OVERVIEW;
  console.info("Fetching frontier draws prize overview");

  try {
    const res = await splBaseClient.get(url);
    const data = res.data;

    // Handle API-level error even if HTTP status is 200
    if (!data || !Array.isArray(data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }

    console.info(`Fetched ${data.length} frontier draws prize cards`);

    return data as RankedDrawsPrizeCard[];
  } catch (error) {
    console.error(
      `Failed to fetch frontier draws prize overview: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchReckoningDrawsPrizeOverview(): Promise<RankedDrawsPrizeCard[]> {
  try {
    const { data } = await splBaseClient.get(SPL_API.RECKONING_DRAWS_PRIZE_OVERVIEW);
    if (!Array.isArray(data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return data as RankedDrawsPrizeCard[];
  } catch (error) {
    console.error("Failed to fetch Reckoning prize overview:", error);
    throw error;
  }
}

export async function fetchReckoningRecentPrizes(foil: number): Promise<MintHistoryByDateItem[]> {
  try {
    const { data } = await splBaseClient.get(SPL_API.RECKONING_RECENT_PRIZES, {
      params: { foil },
    });
    if (!data || !Array.isArray(data.mints)) {
      throw new Error("Invalid response from Splinterlands API: expected mints array");
    }
    return data.mints as MintHistoryByDateItem[];
  } catch (error) {
    console.error(`Failed to fetch Reckoning recent prizes for foil ${foil}:`, error);
    throw error;
  }
}

/**
 * Fetch recent prizes from ranked draws
 */
export async function fetchRankedDrawsRecentPrizes(foil: number): Promise<MintHistoryByDateItem[]> {
  const url = SPL_API.RANKED_DRAWS_RECENT_PRIZES;
  console.info(`Fetching ranked draws recent prizes for foil ${foil}`);

  try {
    const res = await splBaseClient.get(url, { params: { foil } });
    const data = res.data;

    if (Array.isArray(data)) return data as MintHistoryByDateItem[];
    if (data && Array.isArray(data.mints)) return data.mints as MintHistoryByDateItem[];

    throw new Error("Invalid response from Splinterlands API: expected array");
  } catch (error) {
    console.error(
      `Failed to fetch ranked draws recent prizes: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

/**
 * Fetch recent prizes from frontier draws
 */
export async function fetchFrontierDrawsRecentPrizes(
  foil: number
): Promise<MintHistoryByDateItem[]> {
  const url = SPL_API.FRONTIER_DRAWS_RECENT_PRIZES;
  console.info(`Fetching frontier draws recent prizes for foil ${foil}`);

  try {
    const res = await splBaseClient.get(url, { params: { foil } });
    const data = res.data;

    if (Array.isArray(data)) return data as MintHistoryByDateItem[];
    if (data && Array.isArray(data.mints)) return data.mints as MintHistoryByDateItem[];

    throw new Error("Invalid response from Splinterlands API: expected array");
  } catch (error) {
    console.error(
      `Failed to fetch frontier draws recent prizes: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Prices API  (https://prices.splinterlands.com)
// ---------------------------------------------------------------------------

export interface SplPrices {
  hive: number;
  dec: number;
  sps: number;
  voucher?: number;
  [key: string]: number | undefined;
}

const splPricesClient = axios.create({
  baseURL: SPL_PRICES_BASE_URL,
  timeout: 15000,
  headers: { "User-Agent": SPL_USER_AGENT },
});

// ---------------------------------------------------------------------------
// Tournaments
// ---------------------------------------------------------------------------

export interface SplTournamentPlayer {
  player: string;
  finish: number | null;
  wins: number;
  losses: number;
  draws: number;
  prize: string | null;
  ext_prize_info: string | null;
  fee_amount: string | null;
}

export interface SplTournamentRound {
  status: number;
  start_date: string;
}

export interface SplTournament {
  name: string;
  status: number;
  num_players: number;
  players: SplTournamentPlayer[];
  rounds: SplTournamentRound[];
  data: { rating_level: number };
}

/** Fetch a single tournament by ID. */
export async function fetchTournament(id: string): Promise<SplTournament | null> {
  try {
    const res = await splBaseClient.get(SPL_API.TOURNAMENT_FIND, { params: { id } });
    return res.data as SplTournament;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Market transaction lookup
// ---------------------------------------------------------------------------

/** Fetch a transaction by trx_id (v1 API) to resolve card UIDs from a listing. */
export async function fetchTransactionLookup(
  trxId: string
): Promise<SplTransactionLookupResponse | null> {
  try {
    const res = await splBaseClient.get<Record<string, unknown>>(SPL_API.TRANSACTION_LOOKUP, {
      params: { trx_id: trxId },
    });
    return normalizeTransactionLookup(res.data);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Prices
// ---------------------------------------------------------------------------

/** Fetch current token prices from prices.splinterlands.com/prices. */
export async function fetchSplPrices(): Promise<SplPrices> {
  try {
    const res = await splPricesClient.get<SplPrices>(SPL_PRICES_API.PRICES);
    if (!res.data || typeof res.data.hive !== "number") {
      throw new Error("Invalid prices response");
    }
    return res.data;
  } catch (error) {
    logger.error(
      `Failed to fetch SPL prices: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchCompletedFrontierDraws(): Promise<SplFortuneDraw[]> {
  try {
    const res = await splBaseClient.get(SPL_API.FRONTIER_DRAWS_COMPLETE);
    if (!res.data) {
      throw new Error("Invalid response from Splinterlands API");
    }
    return (res.data as SplCompleteFortuneDraws).draws ?? [];
  } catch (error) {
    logger.error(
      `Failed to fetch completed frontier draws: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchCompletedRankedDraws(): Promise<SplFortuneDraw[]> {
  try {
    const res = await splBaseClient.get(SPL_API.RANKED_DRAWS_COMPLETE);
    if (!res.data) {
      throw new Error("Invalid response from Splinterlands API");
    }
    return (res.data as SplCompleteFortuneDraws).draws ?? [];
  } catch (error) {
    logger.error(
      `Failed to fetch completed ranked draws: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchRankedDrawEntries(drawId: number): Promise<SplFortuneEntry[]> {
  try {
    const res = await splBaseClient.get(SPL_API.RANKED_DRAWS_ENTRIES_COMPLETED, {
      params: { id: drawId },
    });
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplFortuneEntry[];
  } catch (error) {
    logger.error(
      `Failed to fetch completed ranked draw entries for draw ${drawId}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchFrontierDrawEntries(drawId: number): Promise<SplFortuneEntry[]> {
  try {
    const res = await splBaseClient.get(SPL_API.FRONTIER_DRAWS_ENTRIES_COMPLETED, {
      params: { id: drawId },
    });
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplFortuneEntry[];
  } catch (error) {
    logger.error(
      `Failed to fetch completed frontier draw entries for draw ${drawId}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchRankedDrawAvailablePrizes(atDate: Date): Promise<SplAvailablePrize[]> {
  try {
    const res = await splBaseClient.get(SPL_API.RANKED_DRAWS_AVAILABLE_PRIZES, {
      params: { at_date: new Date(atDate).toISOString() },
    });
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplAvailablePrize[];
  } catch (error) {
    logger.error(
      `Failed to fetch available ranked draw prizes for date ${atDate}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}

export async function fetchFrontierDrawAvailablePrizes(atDate: Date): Promise<SplAvailablePrize[]> {
  try {
    const res = await splBaseClient.get(SPL_API.FRONTIER_DRAWS_AVAILABLE_PRIZES, {
      params: { at_date: new Date(atDate).toISOString() },
    });
    if (!res.data || !Array.isArray(res.data)) {
      throw new Error("Invalid response from Splinterlands API: expected array");
    }
    return res.data as SplAvailablePrize[];
  } catch (error) {
    logger.error(
      `Failed to fetch available frontier draw prizes for date ${atDate}: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw error;
  }
}
