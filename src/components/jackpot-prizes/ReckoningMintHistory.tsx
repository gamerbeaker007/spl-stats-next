import ClientCardGrid from "@/components/jackpot-prizes/ClientCardGrid";
import { getCardDetails } from "@/lib/backend/actions/jackpot-prizes/cardDetails";
import { RECKONING_EDITION } from "@/lib/shared/edition-utils";
import { getCachedReckoningDrawsOverview } from "@/lib/backend/cache/jackpot-cache";

export default async function ReckoningMintHistory() {
  const [overview, cardDetails] = await Promise.all([
    getCachedReckoningDrawsOverview(),
    getCardDetails(),
  ]);

  return (
    <ClientCardGrid
      prizeData={overview.data}
      fetchedAt={overview.fetchedAt}
      cardDetails={cardDetails}
      title="Reckoning Mint History"
      subtitle="Cards available in Reckoning draws"
      showRecentWinnersForEdition={RECKONING_EDITION}
      showGoldFoil
    />
  );
}
