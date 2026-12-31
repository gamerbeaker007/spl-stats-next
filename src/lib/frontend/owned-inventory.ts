import { getPlayerInventory } from "@/lib/backend/actions/player-actions";
import { fetchAccountInventory } from "@/lib/frontend/spl-browser-api";
import { getSplSession } from "@/lib/frontend/spl-session";
import type { SplInventoryItem } from "@/types/spl/jackpot";

/**
 * Live item inventory of the user's own or one of their monitored accounts.
 *
 * `/players/inventory` requires an SPL JWT. The account the user is logged in
 * with is read from the browser with their own token; other accounts go through
 * a Server Action that uses the stored token, which never leaves the server.
 * Throws with a user-facing message when the account is not monitored or its
 * token needs re-authentication.
 */
export async function loadOwnInventory(account: string): Promise<SplInventoryItem[]> {
  if (getSplSession()?.username === account.trim().toLowerCase()) {
    return fetchAccountInventory(account.trim().toLowerCase());
  }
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
