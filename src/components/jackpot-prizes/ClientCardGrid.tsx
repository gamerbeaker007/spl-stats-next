"use client";

import { DataFreshness } from "@/components/jackpot-prizes/DataFreshness";
import {
  MultiRecentWinnersSection,
  RecentWinnersConfig,
} from "@/components/jackpot-prizes/MultiRecentWinnersSection";
import {
  RECENT_WINNER_CARD_HEIGHT,
  RECENT_WINNER_CARD_WIDTH,
  RecentWinnersCarousel,
} from "@/components/jackpot-prizes/RecentWinnersCarousel";
import { APP_BAR_HEIGHT } from "@/components/top-bar/TopBar";
import { useRecentWinners } from "@/hooks/jackpot-prizes/useRecentWinners";
import { CardPrizeData } from "@/types/jackpot-prizes/shared";
import { SplCardDetail } from "@/types/spl/cardDetails";
import {
  Box,
  Alert,
  Container,
  Divider,
  Skeleton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useCallback, useMemo, useState } from "react";
import Card from "./Card";
import DetailPane, { PaneSelection } from "./DetailPane";
import RarityFilter from "./RarityFilter";

interface Props {
  prizeData: CardPrizeData[];
  cardDetails: SplCardDetail[];
  title: string;
  subtitle?: string;
  showRecentWinnersForEdition?: number;
  recentWinnersConfigs?: RecentWinnersConfig[];
  fetchedAt?: string;
  showGoldFoil?: boolean;
}

const JACKPOT_NAV_HEIGHT = 48;
const DESKTOP_SIDE_PANE_TOP = APP_BAR_HEIGHT + JACKPOT_NAV_HEIGHT + 16;
const DESKTOP_SIDE_PANE_WIDTH = 380;
const DESKTOP_CONTENT_HEIGHT = `calc(100dvh - ${DESKTOP_SIDE_PANE_TOP}px)`;

export default function ClientCardGrid({
  prizeData,
  cardDetails,
  title,
  subtitle,
  showRecentWinnersForEdition,
  recentWinnersConfigs,
  fetchedAt,
  showGoldFoil = false,
}: Props) {
  const [selectedRarities, setSelectedRarities] = useState<number[]>([]);
  const [paneSelection, setPaneSelection] = useState<PaneSelection | null>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const handleFoilClick = useCallback((card: SplCardDetail, prize: CardPrizeData, foil: number) => {
    setPaneSelection((prev) =>
      prev?.card.id === card.id && prev?.foil === foil ? null : { card, prizeData: prize, foil }
    );
  }, []);

  const toggleRarity = useCallback((rarity: number) => {
    setSelectedRarities((prev) =>
      prev.includes(rarity) ? prev.filter((r) => r !== rarity) : [...prev, rarity]
    );
  }, []);

  const filteredCards = useMemo(() => {
    if (selectedRarities.length === 0) return prizeData;
    return prizeData.filter((prize) => {
      const card = cardDetails.find((c) => c.id === prize.card_detail_id);
      return card && selectedRarities.includes(card.rarity);
    });
  }, [prizeData, cardDetails, selectedRarities]);

  const totals = useMemo(
    () =>
      prizeData.reduce(
        (acc, card) => {
          acc.total += card.total;
          acc.total_minted += card.total_minted;
          return acc;
        },
        { total: 0, total_minted: 0 }
      ),
    [prizeData]
  );

  const totalsFiltered = useMemo(
    () =>
      filteredCards.reduce(
        (acc, card) => {
          acc.total += card.total;
          acc.total_minted += card.total_minted;
          return acc;
        },
        { total: 0, total_minted: 0 }
      ),
    [filteredCards]
  );

  const winnersLabel = `Recent Winners (last 8 days)`;
  const {
    winners,
    loading: winnersLoading,
    fetchedAt: winnersFetchedAt,
    error: winnersError,
  } = useRecentWinners(recentWinnersConfigs ? undefined : showRecentWinnersForEdition);

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4, display: "flex" }}>
        <Stack>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="h4">{title}</Typography>
            <DataFreshness timestamp={fetchedAt} source="server-cache" provider="Splinterlands" />
          </Stack>
          {subtitle && <Typography variant="body1">{subtitle}</Typography>}

          <Typography variant="body1">
            Totals: {totals.total_minted} minted / {totals.total} cards
          </Typography>
        </Stack>
      </Box>

      {/* Multi-edition recent winners */}
      {recentWinnersConfigs !== undefined && (
        <MultiRecentWinnersSection configs={recentWinnersConfigs} cardDetails={cardDetails} />
      )}

      {/* Single-edition recent winners carousel (legacy) */}
      {recentWinnersConfigs === undefined && showRecentWinnersForEdition !== undefined && (
        <Box sx={{ mb: 2, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            {winnersLabel}{" "}
            <DataFreshness
              timestamp={winnersFetchedAt}
              source="server-cache"
              provider="Splinterlands"
            />
          </Typography>

          {winnersLoading ? (
            <Box sx={{ display: "flex", gap: "10px", py: 1, overflow: "hidden", maxWidth: "100%" }}>
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton
                  key={i}
                  variant="rounded"
                  width={RECENT_WINNER_CARD_WIDTH}
                  height={RECENT_WINNER_CARD_HEIGHT}
                  sx={{ flexShrink: 0 }}
                />
              ))}
            </Box>
          ) : winnersError ? (
            <Alert severity="error">{winnersError}</Alert>
          ) : (
            <RecentWinnersCarousel winners={winners} cardDetails={cardDetails} />
          )}
        </Box>
      )}

      {recentWinnersConfigs === undefined && showRecentWinnersForEdition !== undefined && (
        <Divider sx={{ mb: 4 }} />
      )}

      <Box sx={{ mb: 4, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <Stack>
          <RarityFilter selected={selectedRarities} onToggle={toggleRarity} />
          <Typography variant="caption" align="center">
            Filtered: {totalsFiltered.total_minted} minted / {totalsFiltered.total} cards
          </Typography>
        </Stack>
      </Box>

      <Box
        sx={{
          display: "flex",
          gap: 3,
          alignItems: "flex-start",
          height: { md: DESKTOP_CONTENT_HEIGHT },
        }}
      >
        <Box
          sx={{
            flex: 1,
            p: 1,
            minWidth: 0,
            maxHeight: DESKTOP_CONTENT_HEIGHT,
            overflowY: "auto",
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(2, 1fr)",
            },
            gap: 3,
          }}
        >
          {filteredCards.map((prize) => {
            const card = cardDetails.find((c) => c.id === prize.card_detail_id);
            const isCardSelected = paneSelection?.card.id === card?.id;
            return card ? (
              <Card
                key={card.id}
                prizeData={prize}
                card={card}
                onFoilClick={(foil) => handleFoilClick(card, prize, foil)}
                selectedFoil={isCardSelected ? paneSelection?.foil : null}
                showGoldFoil={showGoldFoil}
              />
            ) : null;
          })}
        </Box>

        {/* Desktop side pane — hidden on mobile (drawer is used instead) */}
        {!isMobile && (
          <Box
            sx={{
              width: DESKTOP_SIDE_PANE_WIDTH,
              flexShrink: 0,
              alignSelf: "flex-start",
              height: DESKTOP_CONTENT_HEIGHT,
            }}
          >
            <DetailPane selection={paneSelection} onClose={() => setPaneSelection(null)} />
          </Box>
        )}
      </Box>

      {/* Mobile drawer */}
      {isMobile && <DetailPane selection={paneSelection} onClose={() => setPaneSelection(null)} />}
    </Container>
  );
}
