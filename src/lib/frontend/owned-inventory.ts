import { getPlayerInventory } from "@/lib/backend/actions/player-actions";
import type { SplInventoryItem } from "@/types/spl/jackpot";

/**
 * Live item inventory of one of the user's monitored accounts.
 *
 * `/players/inventory` now requires an SPL JWT, so it can no longer be called
 * from the browser: it goes through a Server Action that uses the account's
 * stored token. Throws with a user-facing message when the account is not
 * monitored or its token needs re-authentication.
 */
export async function loadOwnInventory(account: string): Promise<SplInventoryItem[]> {
  const result = await getPlayerInventory(account);
  switch (result.status) {
    case "ok":
    case "partial":
      return result.data;
    case "needs_reauth":
      throw new Error(
        `Your Splinterlands login for ${account} has expired. Re-authenticate the account to load its items.`
      );
    case "error":
      throw new Error(result.message);
  }
}
