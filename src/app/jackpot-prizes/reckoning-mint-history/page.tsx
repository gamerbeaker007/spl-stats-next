import ReckoningMintHistory from "@/components/jackpot-prizes/ReckoningMintHistory";
import LoadingSkeleton from "@/components/jackpot-prizes/LoadingSkeleton";
import PageErrorBoundary from "@/components/shared/error-boundaries/PageErrorBoundary";
import { Suspense } from "react";

export default function ReckoningMintHistoryPage() {
  return (
    <PageErrorBoundary>
      <Suspense fallback={<LoadingSkeleton />}>
        <ReckoningMintHistory />
      </Suspense>
    </PageErrorBoundary>
  );
}
