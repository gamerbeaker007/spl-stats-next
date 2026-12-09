import { SplFormat } from "@/types/spl/format";
import {
  foundation_league_icon_url,
  modern_league_icon_url,
  pack_beta_icon_url,
  pack_chaos_icon_url,
  pack_foundations_icon_url,
  pack_rift_icon_url,
  wild_league_icon_url,
} from "./staticsIconUrls";

export const largeNumberFormat = (balance: string | number) => {
  const numValue = typeof balance === "string" ? Number.parseFloat(balance) : balance;

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 3,
  }).format(numValue);
};

/** Energy regenerates up to this cap; a balance above it (chests, potions, purchases) is kept. */
export const ENERGY_REGEN_CAP = 50;

export const calculateEnergy = (
  ecr: number,
  lastUpdatedTime: string,
  regenCap: number = ENERGY_REGEN_CAP
): number => {
  const lastUpdatedTimeDate = new Date(lastUpdatedTime);
  const msInOneHour = 60 * 60 * 1000;
  const hourlyRechargeRate = 1;
  const currentTimeMs = Date.now();
  const lastUpdatedTimeMs = lastUpdatedTimeDate.getTime();
  const regeneratedEnergy =
    ((currentTimeMs - lastUpdatedTimeMs) / msInOneHour) * hourlyRechargeRate;
  const ecrValue = typeof ecr === "string" ? Number.parseFloat(ecr) : ecr;
  if (ecrValue >= regenCap) return Math.floor(ecrValue);
  return Math.floor(Math.min(ecrValue + regeneratedEnergy, regenCap));
};

export const leagueNames = [
  "Novice",
  "Bronze III",
  "Bronze II",
  "Bronze I",
  "Silver III",
  "Silver II",
  "Silver I",
  "Gold III",
  "Gold II",
  "Gold I",
  "Diamond III",
  "Diamond II",
  "Diamond I",
  "Champion III",
  "Champion II",
  "Champion I",
];

const packIconMap: { [key: string]: string } = {
  1: pack_beta_icon_url,
  7: pack_chaos_icon_url,
  8: pack_rift_icon_url,
  15: pack_foundations_icon_url,
};

export const findPackIconUrl = (edition: number): string => {
  return packIconMap[edition];
};

export function findLeagueLogoUrl(format: SplFormat, league: number): string | null {
  const formatIconUrlMap: Record<SplFormat, string> = {
    foundation: foundation_league_icon_url,
    wild: wild_league_icon_url,
    modern: modern_league_icon_url,
  };
  const leagueIconUrl = formatIconUrlMap[format] ?? wild_league_icon_url;
  return leagueIconUrl.replace("0.png", `${league}.png`);
}
