"use server";

import { revalidateTagsAction } from "@/lib/backend/actions/cache-actions";
import { splLogin } from "@/lib/backend/api/spl/spl-api";
import { verifySplJwt } from "@/lib/backend/api/spl/spl-authenticated-api";
import {
  deleteSplJwtCookie,
  deleteUserCookie,
  getSessionIdFromCookie,
  setSplJwtCookie,
  setUserCookie,
} from "@/lib/backend/auth/cookie";
import { decryptToken, encryptToken } from "@/lib/backend/auth/encryption";
import { verifyHiveSignature } from "@/lib/backend/auth/hive-verify";
import {
  deleteSyncStatesByUsername,
  resetSyncStatesOnReAuth,
} from "@/lib/backend/db/account-sync-states";
import {
  deleteOpponentBattleCardsByAccount,
  deletePlayerBattleCardsByAccount,
} from "@/lib/backend/db/battle-cards";
import {
  countMonitoredAccountsBySplAccount,
  createMonitoredAccount,
  deleteMonitoredAccount,
  findMonitoredAccount,
  findMonitoredAccountById,
  listMonitoredAccounts,
  upsertMonitoredAccount,
} from "@/lib/backend/db/monitored-accounts";
import { deletePlayerLeaderboardByUsername } from "@/lib/backend/db/player-leaderboard";
import { deletePortfolioInvestmentsByUsername } from "@/lib/backend/db/portfolio-investments";
import { deletePortfolioSnapshotsByUsername } from "@/lib/backend/db/portfolio-snapshots";
import { deleteSeasonBalancesByUsername } from "@/lib/backend/db/season-balances";
import {
  createSession,
  deleteSession,
  getValidSession,
  pruneExpiredSessions,
} from "@/lib/backend/db/sessions";
import {
  deleteSplAccount,
  findSplAccountByUsername,
  getSplAccountCredentials,
  getSplAccountTokenStatus,
  resetSplAccountWorkerSync,
  updateSplAccountStatus,
  upsertSplAccount,
} from "@/lib/backend/db/spl-accounts";
import { getUserById, upsertUser } from "@/lib/backend/db/users";
import logger from "@/lib/backend/log/logger.server";
import { rethrowFrameworkErrors } from "@/lib/backend/next-errors";
import { JWT_WARN_DAYS } from "@/lib/shared/token-constants";
import { getTokenExpiryState } from "@/lib/shared/token-utils";
import type { SplLoginResponse } from "@/types/spl/auth";

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unknown error";
}

/**
 * Reads the session cookie, verifies the HMAC, then checks the Session table.
 * Returns the userId only if the session exists and has not expired.
 */
async function getValidatedUserId(): Promise<string | null> {
  const sessionId = await getSessionIdFromCookie();
  if (!sessionId) return null;
  const session = await getValidSession(sessionId);
  if (!session) return null;
  return session.userId;
}

// ─── SPL tokens ──────────────────────────────────────────────────────────────

function jwtExpiry(login: SplLoginResponse): Date | null {
  return login.jwt_expiration_dt ? new Date(login.jwt_expiration_dt) : null;
}

/** Stores the account's JWT, encrypted, for the worker and the server-side reads. */
function storeSplToken(username: string, login: SplLoginResponse) {
  const { encryptedValue, iv, authTag } = encryptToken(login.jwt_token);
  return upsertSplAccount(username, encryptedValue, iv, authTag, jwtExpiry(login));
}

/** Makes the worker and the dashboard pick up a token that replaces an unusable one. */
async function resetAfterReAuth(username: string) {
  await resetSyncStatesOnReAuth(username);
  // Clear the worker sync timestamp so this account is picked up immediately
  // in the next worker queue check.
  await resetSplAccountWorkerSync(username);
  // Expire this account's cached dashboard reads — otherwise the fresh token
  // still serves entries fetched while the old one was dead and the re-auth
  // looks like it did nothing.
  await revalidateTagsAction([{ type: "dashboard-account", usernames: [username] }]);
}

/**
 * Trades the login signature for the user's own SPL JWT and puts it in the
 * browser-readable cookie. Returns false when SPL gave none: the login to this
 * site still counts then, only SPL reads that need a token are unavailable.
 */
async function startSplSession(
  username: string,
  timestamp: number,
  signature: string
): Promise<boolean> {
  try {
    const login = await splLogin(username, timestamp, signature, { retry: false });
    // SPL resolves identity from the signing key (shared posting keys), so the
    // token can belong to another account.
    if (!login.jwt_token || login.name.toLowerCase() !== username) {
      throw new Error(`no JWT for this account (got '${login.name}')`);
    }

    // A new login may end the previous token, so keep a stored one current.
    const stored = await findSplAccountByUsername(username);
    if (stored) {
      await storeSplToken(username, login);
      const wasUnusable =
        stored.tokenStatus === "invalid" || getTokenExpiryState(stored.jwtExpiresAt) === "expired";
      if (wasUnusable) await resetAfterReAuth(username);
    }

    await setSplJwtCookie(login.jwt_token, jwtExpiry(login));
    return true;
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.warn(`SPL login failed for ${username}: ${errorMessage(error)}`);
    // Never leave a previous user's token behind.
    await deleteSplJwtCookie();
    return false;
  }
}

// ─── Auth status ─────────────────────────────────────────────────────────────

export async function getAuthStatus() {
  try {
    const user = await getCurrentUser();
    if (!user) return { authenticated: false, username: null };
    return { authenticated: true, username: user.username };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`getAuthStatus error: ${error}`);
    return { authenticated: false, username: null };
  }
}

// ─── Login ───────────────────────────────────────────────────────────────────

export async function loginAction(username: string, timestamp: number, signature: string) {
  try {
    logger.info(`loginAction: ${username}`);

    // Reject signatures older than 5 minutes to prevent replay attacks
    if (Date.now() - timestamp > 5 * 60 * 1000) {
      return { success: false, error: "Signature expired. Please try again." };
    }

    const message = `${username.toLowerCase()}${timestamp}`;
    const valid = await verifyHiveSignature(username, message, signature);
    if (!valid) {
      logger.warn(`loginAction: invalid Hive signature for ${username}`);
      return { success: false, error: "Invalid signature. Please try again." };
    }

    const user = await upsertUser(username);
    await pruneExpiredSessions();
    const session = await createSession(user.id);
    await setUserCookie(session.id);

    const splSession = await startSplSession(username.toLowerCase(), timestamp, signature);

    logger.info(`User ${username} logged in successfully (SPL token: ${splSession})`);
    return { success: true, username: user.username, splSession };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`loginAction error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

// ─── Logout ──────────────────────────────────────────────────────────────────

export async function logoutAction() {
  try {
    const sessionId = await getSessionIdFromCookie();
    if (sessionId) await deleteSession(sessionId);
    await deleteUserCookie();
    await deleteSplJwtCookie();
    return { success: true };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`logout error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

// ─── Monitor accounts: smart-add ─────────────────────────────────────────────

/**
 * Called after a successful Keychain signature to add a monitored account.
 *
 * Smart-link logic:
 *  - If SplAccount already exists in the DB (added by another user) → create the
 *    MonitoredAccount junction row only; no SPL API call needed.
 *  - If SplAccount is new → validate via SPL API, store encrypted token, then link.
 *
 * Keychain is always required so the caller proves they hold the posting key.
 */
export async function addMonitoredAccountWithKeychain(
  username: string,
  timestamp: number,
  signature: string
) {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return { success: false, error: "Not logged in" };

    const lc = username.toLowerCase();
    logger.info(`addMonitoredAccountWithKeychain: ${lc} for user ${userId}`);

    // Already in this user's list → caller shows a warning, not an error.
    const existingLink = await findMonitoredAccount(userId, lc);
    if (existingLink)
      return {
        success: false as const,
        alreadyMonitoring: true as const,
        error: "Account is already in your monitored list",
      };

    // Reject signatures older than 5 minutes to prevent replay attacks
    if (Date.now() - timestamp > 5 * 60 * 1000) {
      return { success: false, error: "Signature expired. Please try again." };
    }

    // Verify posting-key ownership against Hive blockchain before any DB/SPL writes
    const message = `${lc}${timestamp}`;
    const sigValid = await verifyHiveSignature(lc, message, signature);
    if (!sigValid) {
      logger.warn(`addMonitoredAccountWithKeychain: invalid Hive signature for ${lc}`);
      return { success: false, error: "Invalid Hive signature. Please try again." };
    }

    // SplAccount already in DB (linked by another user)?
    // Signature already verified — token is already stored — just link.
    const existingSpl = await findSplAccountByUsername(lc);
    if (existingSpl) {
      const link = await createMonitoredAccount(userId, existingSpl.id, lc);
      logger.info(`Linked existing SplAccount '${lc}' for user ${userId} (no SPL API call)`);
      return {
        success: true,
        accountId: link.id,
        username: lc,
        jwtExpiresAt: existingSpl.jwtExpiresAt,
      };
    }

    // New account — fetch SPL token and store it.
    const splResponse = await splLogin(lc, timestamp, signature);
    if (!splResponse.jwt_token) {
      return { success: false, error: "No JWT token received from Splinterlands" };
    }

    // Guard: SPL API resolves identity from the signing key, not the `name` param.
    // If the response name doesn't match lc, the Keychain signature belongs to a
    // different account (e.g. shared posting key across multiple accounts).
    if (splResponse.name.toLowerCase() !== lc) {
      logger.warn(
        `addMonitoredAccount: SPL identity mismatch — requested '${lc}' but token belongs to '${splResponse.name}'`
      );
      return {
        success: false,
        error: `Keychain signed as '${splResponse.name}', not '${lc}'. Please sign with the correct account's key.`,
      };
    }

    // Upserts, in case another user raced in since the check above.
    const splAccount = await storeSplToken(lc, splResponse);

    const link = await upsertMonitoredAccount(userId, splAccount.id, lc);

    logger.info(`Monitored account '${lc}' added for user ${userId}`);
    return {
      success: true,
      accountId: link.id,
      username: lc,
      jwtExpiresAt: jwtExpiry(splResponse),
    };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`addMonitoredAccountWithKeychain error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function getCurrentUser() {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return null;

    return await getUserById(userId);
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`getCurrentUser error: ${error}`);
    return null;
  }
}

export async function getMonitoredAccounts() {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return [];

    return await listMonitoredAccounts(userId);
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`getMonitoredAccounts error: ${error}`);
    return [];
  }
}

export async function reAuthMonitoredAccount(
  username: string,
  timestamp: number,
  signature: string
) {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return { success: false, error: "Not logged in" };

    const lc = username.toLowerCase();
    logger.info(`reAuthMonitoredAccount: ${lc} for user ${userId}`);

    // Reject signatures older than 5 minutes to prevent replay attacks
    if (Date.now() - timestamp > 5 * 60 * 1000) {
      return { success: false, error: "Signature expired. Please try again." };
    }

    // Verify posting-key ownership against Hive blockchain
    const message = `${lc}${timestamp}`;
    const sigValid = await verifyHiveSignature(lc, message, signature);
    if (!sigValid) {
      logger.warn(`reAuthMonitoredAccount: invalid Hive signature for ${lc}`);
      return { success: false, error: "Invalid Hive signature. Please try again." };
    }

    // Verify the caller actually monitors this account
    const monitored = await findMonitoredAccount(userId, lc);
    if (!monitored) {
      return { success: false, error: "Account not in your monitored list" };
    }

    const splResponse = await splLogin(lc, timestamp, signature);
    if (!splResponse.jwt_token) {
      return { success: false, error: "No JWT token received from Splinterlands" };
    }

    // Guard: SPL API resolves identity from the signing key, not the `name` param.
    if (splResponse.name.toLowerCase() !== lc) {
      logger.warn(
        `reAuthMonitoredAccount: SPL identity mismatch — requested '${lc}' but token belongs to '${splResponse.name}'`
      );
      return {
        success: false,
        error: `Keychain signed as '${splResponse.name}', not '${lc}'. Please sign with the correct account's key.`,
      };
    }

    const jwtExpiresAt = jwtExpiry(splResponse);
    await storeSplToken(lc, splResponse);
    await resetAfterReAuth(lc);

    logger.info(`JWT refreshed for '${lc}', expires ${jwtExpiresAt?.toISOString() ?? "unknown"}`);
    return { success: true, username: lc, jwtExpiresAt };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`reAuthMonitoredAccount error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

export async function verifyMonitoredAccountToken(monitoredAccountId: string) {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return { success: false, error: "Not logged in" };

    const record = await findMonitoredAccountById(monitoredAccountId, userId);
    if (!record) return { success: false, error: "Account not found" };

    const creds = await getSplAccountCredentials(record.username);
    if (!creds) return { success: false, error: "SplAccount not found" };

    // If we have a JWT expiry date, use it directly — no API call needed.
    if (creds.jwtExpiresAt) {
      const expired = creds.jwtExpiresAt < new Date();
      const status = expired ? ("invalid" as const) : ("valid" as const);
      await updateSplAccountStatus(record.splAccountId, status);
      return { success: true, status };
    }

    // Legacy path: no expiry date stored — decrypt and verify via API.
    let jwtToken: string;
    try {
      jwtToken = decryptToken(creds.encryptedToken, creds.iv, creds.authTag);
    } catch {
      await updateSplAccountStatus(record.splAccountId, "invalid");
      return { success: true, status: "invalid" as const };
    }

    const verifyResult = await verifySplJwt(record.username, jwtToken);
    if (verifyResult === "error") {
      // Transient failure — keep existing status, report unknown
      return { success: true, status: "unknown" as const };
    }
    const status = verifyResult === "valid" ? ("valid" as const) : ("invalid" as const);
    await updateSplAccountStatus(record.splAccountId, status);

    return { success: true, status };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`verifyMonitoredAccountToken error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

export async function getAccountTokenStatus(
  username: string
): Promise<"valid" | "invalid" | "unknown" | "not_found"> {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return "not_found";

    // Caller must monitor this account — prevents probing arbitrary usernames.
    const link = await findMonitoredAccount(userId, username.toLowerCase());
    if (!link) return "not_found";

    const account = await getSplAccountTokenStatus(username.toLowerCase());
    if (!account) return "not_found";
    // Treat a locally-expired JWT as invalid even if the worker hasn't marked it yet.
    if (
      account.tokenStatus === "valid" &&
      account.jwtExpiresAt &&
      account.jwtExpiresAt < new Date()
    ) {
      return "invalid";
    }
    return account.tokenStatus as "valid" | "invalid" | "unknown";
  } catch {
    return "not_found";
  }
}

export async function removeMonitoredAccount(accountId: string) {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return { success: false, error: "Not logged in" };

    // Fetch before delete to get splAccountId for orphan check
    const record = await findMonitoredAccountById(accountId, userId);
    if (!record) return { success: false, error: "Account not found" };

    await deleteMonitoredAccount(accountId, userId);

    // If no other user monitors the same SplAccount, delete the token and all collected data
    const remainingLinks = await countMonitoredAccountsBySplAccount(record.splAccountId);
    if (remainingLinks === 0) {
      await Promise.all([
        deleteSplAccount(record.splAccountId),
        deleteSyncStatesByUsername(record.username),
        deleteSeasonBalancesByUsername(record.username),
        deletePlayerLeaderboardByUsername(record.username),
        deletePlayerBattleCardsByAccount(record.username),
        deleteOpponentBattleCardsByAccount(record.username),
        deletePortfolioSnapshotsByUsername(record.username),
        deletePortfolioInvestmentsByUsername(record.username),
      ]);
      logger.info(`SplAccount ${record.username} deleted — no remaining links, data purged`);
    }

    logger.info(`Monitored account ${record.username} removed`);
    return { success: true };
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`removeMonitoredAccount error: ${error}`);
    return { success: false, error: errorMessage(error) };
  }
}

/** Check whether removing the given monitored account would be the last link to the SplAccount,
 *  meaning all collected data would be permanently deleted on removal. */
export async function checkRemoveScopeAction(accountId: string): Promise<{ isLastUser: boolean }> {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return { isLastUser: false };
    const record = await findMonitoredAccountById(accountId, userId);
    if (!record) return { isLastUser: false };
    const remaining = await countMonitoredAccountsBySplAccount(record.splAccountId);
    return { isLastUser: remaining <= 1 };
  } catch {
    return { isLastUser: false };
  }
}

export interface TokenAlertAccount {
  username: string;
  jwtExpiresAt: Date | null;
  tokenStatus: "valid" | "invalid" | "unknown";
}

/**
 * Returns the caller's monitored accounts that need attention:
 *  - tokenStatus === "invalid" or "unknown"
 *  - JWT expiry is within JWT_WARN_DAYS (expiring soon or already expired)
 *  - tokenStatus === "valid" but jwtExpiresAt is null (legacy account — needs re-auth to enable expiry tracking)
 * Safe to call from a client component — returns [] when not logged in.
 */
export async function getTokenAlertAccounts(): Promise<TokenAlertAccount[]> {
  try {
    const userId = await getValidatedUserId();
    if (!userId) return [];

    const accounts = await listMonitoredAccounts(userId);
    const warnMs = JWT_WARN_DAYS * 24 * 60 * 60 * 1000;
    const now = Date.now();

    return accounts
      .filter((a) => {
        if (a.splAccount.tokenStatus === "invalid") return true;
        if (a.splAccount.tokenStatus === "unknown") return true;
        // Legacy account: valid token but no expiry tracking — prompt re-auth to upgrade
        if (a.splAccount.tokenStatus === "valid" && !a.splAccount.jwtExpiresAt) return true;
        if (a.splAccount.jwtExpiresAt) {
          return a.splAccount.jwtExpiresAt.getTime() - now <= warnMs;
        }
        return false;
      })
      .map((a) => ({
        username: a.username,
        jwtExpiresAt: a.splAccount.jwtExpiresAt,
        tokenStatus: a.splAccount.tokenStatus as "valid" | "invalid" | "unknown",
      }));
  } catch (error) {
    rethrowFrameworkErrors(error);
    logger.error(`getTokenAlertAccounts error: ${error}`);
    return [];
  }
}
