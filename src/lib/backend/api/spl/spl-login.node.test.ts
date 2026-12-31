import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/backend/log/logger.server", () => ({
  default: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

type RequestRecord = {
  method: string | undefined;
  url: string | undefined;
  contentType: string | undefined;
  body: string;
};
let requests: RequestRecord[] = [];
let responses: { status: number; body?: object; headers?: Record<string, string> }[] = [];
let server: Server;
let splLogin: typeof import("@/lib/backend/api/spl/spl-api").splLogin;

beforeAll(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      body += chunk;
    });
    request.on("end", () => {
      requests.push({
        method: request.method,
        url: request.url,
        contentType: request.headers["content-type"],
        body,
      });
      const next = responses.shift();
      if (!next) {
        response.writeHead(500).end();
        return;
      }
      response.writeHead(next.status, { "Content-Type": "application/json", ...next.headers });
      response.end(JSON.stringify(next.body ?? {}));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test server address");
  vi.stubEnv("SPL_API_BASE_URL", `http://127.0.0.1:${address.port}`);
  ({ splLogin } = await import("@/lib/backend/api/spl/spl-api"));
});

beforeEach(() => {
  requests = [];
  responses = [];
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
});

describe("SPL login", () => {
  it("posts the signature as JSON and returns the complete login response", async () => {
    const login = { name: "player", jwt_token: "token", jwt_expiration_dt: "2027-01-01" };
    responses.push({ status: 200, body: login });

    await expect(splLogin("player", 123, "signature")).resolves.toEqual(login);
    expect(requests).toEqual([
      {
        method: "POST",
        url: "/players/v2/login",
        contentType: "application/json",
        body: JSON.stringify({ name: "player", ts: 123, sig: "signature" }),
      },
    ]);
  });

  it("surfaces SPL errors and does not follow redirects", async () => {
    responses.push({ status: 400, body: { error: "Invalid signature" } });
    await expect(splLogin("player", 123, "bad")).rejects.toThrow("Invalid signature");

    responses.push({ status: 307, headers: { Location: "/redirected" } });
    await expect(splLogin("player", 123, "signature")).rejects.toThrow();
    expect(requests).toHaveLength(2);
  });

  it("retries rate limits with the same POST body", async () => {
    responses.push(
      { status: 429, headers: { "Retry-After": "1" } },
      { status: 200, body: { name: "player", jwt_token: "token" } }
    );
    await expect(splLogin("player", 123, "signature")).resolves.toMatchObject({
      jwt_token: "token",
    });
    expect(requests).toHaveLength(2);
    expect(requests[1]).toEqual(requests[0]);
  });

  it("fails at once without retries when asked to", async () => {
    responses.push({ status: 429 }, { status: 200, body: { name: "player", jwt_token: "token" } });
    await expect(splLogin("player", 123, "signature", { retry: false })).rejects.toThrow();
    expect(requests).toHaveLength(1);
  });
});
