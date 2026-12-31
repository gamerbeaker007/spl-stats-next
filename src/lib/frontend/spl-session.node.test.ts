import { fetchAccountInventory, fetchMarketListingRows } from "@/lib/frontend/spl-browser-api";
import { getSplSession } from "@/lib/frontend/spl-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/backend/actions/marketplace-assets-actions", () => ({
  getDecPriceUsdAction: async () => 0.001,
}));

const jwt = (claims: object) => `h.${btoa(JSON.stringify(claims))}.s`;
const future = Math.floor(Date.now() / 1000) + 3600;
const TOKEN = jwt({ sub: "Alice", exp: future });

const fetchMock = vi.fn();
const reply = (status: number, body: unknown = null) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const listings = () =>
  fetchMarketListingRows({ cardDetailId: 1, foil: "regular", edition: 0, type: "buy" });

beforeEach(() => {
  let cookie = `spl_user=x; spl_jwt=${TOKEN}`;
  vi.stubGlobal("document", {
    get cookie() {
      return cookie;
    },
    set cookie(value: string) {
      cookie = value.split(";")[0];
    },
  });
  vi.stubGlobal("fetch", fetchMock.mockReset());
});
afterEach(() => vi.unstubAllGlobals());

describe("SPL session", () => {
  it("reads the token's account and keeps the snapshot stable", () => {
    expect(getSplSession()).toEqual({ username: "alice", token: TOKEN });
    expect(getSplSession()).toBe(getSplSession());
  });

  it("is null for an expired or unreadable token", () => {
    document.cookie = `spl_jwt=${jwt({ sub: "alice", exp: 1 })}`;
    expect(getSplSession()).toBeNull();
    document.cookie = "spl_jwt=garbage";
    expect(getSplSession()).toBeNull();
  });
});

describe("authenticated browser reads", () => {
  it("sends the token with a listings request", async () => {
    reply(200, []);
    await expect(listings()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
  });

  it("does not call SPL without a login", async () => {
    document.cookie = "spl_jwt=";
    await expect(listings()).rejects.toThrow("Sign in to Splinterlands");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("drops a rejected token, but not on other failures", async () => {
    reply(500);
    await expect(listings()).rejects.toThrow("HTTP 500");
    expect(getSplSession()).not.toBeNull();
    reply(401);
    await expect(listings()).rejects.toThrow("Sign in to Splinterlands");
    expect(getSplSession()).toBeNull();
  });

  it("keeps the token when another account's inventory is refused", async () => {
    reply(401);
    await expect(fetchAccountInventory("$MUSIC_JACKPOT")).rejects.toThrow("does not share");
    expect(getSplSession()).not.toBeNull();
  });

  it("never passes off the user's own items as another account's", async () => {
    reply(200, [{ player: "alice" }]);
    await expect(fetchAccountInventory("$MUSIC_JACKPOT")).rejects.toThrow("does not share");
    reply(200, [{ player: "$MUSIC_JACKPOT" }]);
    await expect(fetchAccountInventory("$MUSIC_JACKPOT")).resolves.toHaveLength(1);
  });
});
