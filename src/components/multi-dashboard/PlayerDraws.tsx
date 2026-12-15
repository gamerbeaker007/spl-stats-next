import {
  RECKONING_TIER_3_ENERGY_CAP,
  reckoningTierLabel,
  summarizeReckoningPass,
} from "@/lib/shared/reckoning-pass";
import { calculateEnergy, ENERGY_REGEN_CAP } from "@/lib/utils";
import { SplBalance } from "@/types/spl/balances";
import { SplPlayerDetails } from "@/types/spl/details";
import { SplFrontierDrawStatus, SplReckoningDrawStatus } from "@/types/spl/draws";
import { Box, Card, Chip, Tooltip, Typography } from "@mui/material";
import { MdVerified } from "react-icons/md";

interface Props {
  balances: SplBalance[];
  frontier: SplFrontierDrawStatus | null;
  reckoning: SplReckoningDrawStatus | null;
  playerDetails?: SplPlayerDetails;
}

const MyProgressBar = ({
  value,
  max,
  maxHint,
  extraSegmentStart,
}: {
  value: number;
  max: number;
  /** Explains a non-default regeneration cap. */
  maxHint?: string;
  /** Where extra Tier III energy starts (e.g. 50 of a 75 max). */
  extraSegmentStart?: number;
}) => {
  const clampedValue = Math.max(value, 0);
  const normalizedExtraSegmentStart =
    extraSegmentStart && extraSegmentStart > 0 && extraSegmentStart < max
      ? extraSegmentStart
      : null;
  const baseFillPercent = normalizedExtraSegmentStart
    ? Math.min(clampedValue, normalizedExtraSegmentStart) / max
    : Math.min(clampedValue, max) / max;
  const extraFillPercent = normalizedExtraSegmentStart
    ? Math.max(Math.min(clampedValue, max) - normalizedExtraSegmentStart, 0) / max
    : 0;
  const extraSegmentWidthPercent = normalizedExtraSegmentStart
    ? (max - normalizedExtraSegmentStart) / max
    : 0;
  const extraSegmentLeftPercent = normalizedExtraSegmentStart
    ? normalizedExtraSegmentStart / max
    : 0;

  return (
    <Box>
      <Typography variant="body2">Energy:</Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box
          sx={{
            flex: 1,
            height: 8,
            backgroundColor: "grey.300",
            borderRadius: 1,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <Box
            sx={{
              width: `${Math.min(baseFillPercent * 100, 100)}%`,
              height: "100%",
              backgroundColor: "primary.main",
              borderRadius: 1,
            }}
          />
          {normalizedExtraSegmentStart && (
            <Box
              sx={{
                position: "absolute",
                left: `${extraSegmentLeftPercent * 100}%`,
                top: 0,
                width: `${extraSegmentWidthPercent * 100}%`,
                height: "100%",
                borderLeft: "1px solid",
                borderColor: "divider",
                pointerEvents: "none",
              }}
            >
              <Box
                sx={{
                  width: `${Math.min(extraFillPercent / extraSegmentWidthPercent, 1) * 100}%`,
                  height: "100%",
                  backgroundColor: "secondary.main",
                }}
              />
            </Box>
          )}
        </Box>
        <Typography variant="body2" sx={{ minWidth: "fit-content" }}>
          {Number(value).toFixed(0)} /{" "}
          {maxHint ? (
            <Tooltip title={maxHint}>
              <Box component="span" sx={{ color: "success.main", fontWeight: 600 }}>
                {max}
              </Box>
            </Tooltip>
          ) : (
            max
          )}
        </Typography>
      </Box>
    </Box>
  );
};

export default function PlayerDraws({ balances, frontier, reckoning, playerDetails }: Props) {
  const currentDraw = reckoning?.current_ranked_draw;
  const unclaimedDraw = reckoning?.first_unclaimed_ranked_draw;
  const unclaimedLongshot = reckoning?.first_unclaimed_longshot_draw;
  const passDetails = reckoning?.remaining_pass_details?.[0];
  const pass = passDetails ? summarizeReckoningPass(passDetails) : null;
  const ownedTiers = pass?.tiers.filter((t) => t.weeks > 0) ?? [];

  // Calculate ranked energy from ECR balance; a Tier III pass raises its regen cap.
  const hasTier3Pass = pass?.currentTier === 3;
  const rankedEnergyCap = hasTier3Pass ? RECKONING_TIER_3_ENERGY_CAP : ENERGY_REGEN_CAP;
  const rankedEcr = balances.find((bal) => bal.token === "ECR");
  const rankedEnergy = rankedEcr
    ? calculateEnergy(rankedEcr.balance, rankedEcr.last_reward_time, rankedEnergyCap)
    : 0;

  // Calculate frontier energy from FECR balance
  const frontierEcr = balances.find((bal) => bal.token === "FECR");
  const frontierEnergy = frontierEcr
    ? calculateEnergy(frontierEcr.balance, frontierEcr.last_reward_time)
    : 0;

  // `/players/details` season_pass: 1 = Wild Pass bought for the current season.
  const hasWildPass = playerDetails?.season_pass === 1;

  const hasFrontierMatches = (playerDetails?.season_details?.foundation?.battles ?? 0) > 0;
  const hasRankedMatches =
    ((playerDetails?.season_details?.wild?.battles ?? 0) ||
      (playerDetails?.season_details?.modern?.battles ?? 0)) > 0;

  return (
    <Box mb={2} width={"100%"} minHeight={220}>
      <Typography variant="h6">Battle Modes</Typography>
      <Box sx={{ display: "flex", flexDirection: "row", gap: 2, width: "100%" }}>
        {frontier && hasFrontierMatches && (
          <Card variant="outlined" sx={{ flex: 1, p: 1 }}>
            <Typography variant="subtitle2" color="primary">
              Frontier
            </Typography>
            <MyProgressBar value={frontierEnergy ?? 0} max={ENERGY_REGEN_CAP} />
            {frontier.current_frontier_draw && (
              <>
                <Typography variant="subtitle2" color="secondary">
                  Frontier Draw #{frontier.current_frontier_draw.id}
                </Typography>
                <Typography variant="body2">
                  Entries: {frontier.current_frontier_draw.player_entries} /{" "}
                  {frontier.current_frontier_draw.total_entries}
                </Typography>
              </>
            )}
            {frontier.first_unclaimed_frontier_draw && (
              <Typography variant="body2" color="warning.main">
                Unclaimed Prizes: #{frontier.first_unclaimed_frontier_draw.id}
              </Typography>
            )}
          </Card>
        )}
        {reckoning && (hasRankedMatches || pass) && (
          <Card variant="outlined" sx={{ flex: 1, p: 1 }}>
            <Typography variant="subtitle2" color="primary">
              Ranked
            </Typography>

            <MyProgressBar
              value={rankedEnergy ?? 0}
              max={rankedEnergyCap}
              extraSegmentStart={hasTier3Pass ? ENERGY_REGEN_CAP : undefined}
              maxHint={
                hasTier3Pass
                  ? `Tier III Reckoning pass active: energy regenerates up to ${RECKONING_TIER_3_ENERGY_CAP} instead of ${ENERGY_REGEN_CAP}`
                  : undefined
              }
            />

            {playerDetails && (
              <Chip
                size="small"
                label={`Wildpass: ${hasWildPass ? "Yes" : "No"}`}
                color={hasWildPass ? "success" : "default"}
                sx={{ my: 0.5 }}
              />
            )}

            {currentDraw ? (
              <>
                <Typography variant="subtitle2" color="primary">
                  Reckoning Draw #{currentDraw.id}
                </Typography>
                <Typography variant="body2">
                  Entries: {currentDraw.player_entries} / {currentDraw.total_entries}
                </Typography>
                <Typography variant="body2">
                  Pass this week:{" "}
                  {pass?.currentTier
                    ? reckoningTierLabel(pass.currentTier)
                    : currentDraw.player_has_pass
                      ? "Yes"
                      : "No"}
                </Typography>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No current Reckoning draw available.
              </Typography>
            )}

            {pass &&
              ownedTiers.map((t) => (
                <Typography
                  key={t.tier}
                  variant="body2"
                  sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                >
                  {reckoningTierLabel(t.tier)} {t.weeks}/{pass.totalWeeks}
                  {t.prepaid && (
                    <Tooltip title="Prepaid in the presale: covers every week not upgraded to another tier">
                      <Box component="span" sx={{ display: "inline-flex", color: "success.main" }}>
                        <MdVerified aria-label="Prepaid" />
                      </Box>
                    </Tooltip>
                  )}
                </Typography>
              ))}

            {unclaimedDraw && (
              <Typography variant="body2" color="warning.main">
                Unclaimed Prizes: #{unclaimedDraw.id}
              </Typography>
            )}
            {unclaimedLongshot && (
              <Typography variant="body2" color="warning.main">
                Unclaimed Longshot: #{unclaimedLongshot.id}
              </Typography>
            )}
          </Card>
        )}
      </Box>
    </Box>
  );
}
