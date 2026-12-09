import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnv } from "../../src/config/env.js";

const base = {
  DATABASE_URL: "postgresql://u:p@localhost:5432/db",
  JWT_ACCESS_SECRET: "x".repeat(40),
};

test("defaults for development", () => {
  const c = parseEnv({ ...base });
  assert.equal(c.port, 3000);
  assert.deepEqual(c.corsOrigins, ["http://localhost:5173"]);
  assert.equal(c.trustProxy, false);
  assert.equal(c.rateLimit.read, 300);
});

test("missing DATABASE_URL is rejected", () => {
  assert.throws(() => parseEnv({}), /DATABASE_URL/);
});

test("JWT secret is required and must be long enough", () => {
  assert.throws(() => parseEnv({ DATABASE_URL: base.DATABASE_URL }), /JWT_ACCESS_SECRET/);
  assert.throws(() => parseEnv({ ...base, JWT_ACCESS_SECRET: "short" }), /at least 32/);
});

test("token lifetimes", () => {
  const c = parseEnv({ ...base });
  assert.equal(c.auth.accessTtlSeconds, 900);
  assert.equal(c.auth.refreshTtlMs, 7 * 86400_000);
  assert.equal(c.auth.refreshMaxMs, 30 * 86400_000);
  assert.equal(c.auth.refreshCookiePath, "/auth");
  assert.equal(c.auth.refreshCookieName, "rt");
});

test("production uses the __Secure- cookie prefix and Secure cookies", () => {
  const c = parseEnv({ ...base, NODE_ENV: "production", BASE_URL: "https://a.com", FRONTEND_URL: "https://b.com" });
  assert.equal(c.auth.refreshCookieName, "__Secure-rt");
  assert.equal(c.auth.cookieSecure, true);
  assert.throws(() => parseEnv({ ...base, COOKIE_SAMESITE: "none" }), /requires NODE_ENV=production/);
});

test("invalid PORT is rejected", () => {
  assert.throws(() => parseEnv({ ...base, PORT: "99999" }), /PORT/);
});

test("production requires BASE_URL and FRONTEND_URL", () => {
  assert.throws(() => parseEnv({ ...base, NODE_ENV: "production" }), /BASE_URL/);
  const c = parseEnv({ ...base, NODE_ENV: "production", BASE_URL: "https://sho.rt/", FRONTEND_URL: "https://a.com, https://b.com/" });
  assert.equal(c.baseUrl, "https://sho.rt");
  assert.deepEqual(c.corsOrigins, ["https://a.com", "https://b.com"]);
  assert.equal(c.logLevel, "info");
});

test("TRUST_PROXY parsing", () => {
  assert.equal(parseEnv({ ...base, TRUST_PROXY: "1" }).trustProxy, 1);
  assert.equal(parseEnv({ ...base, TRUST_PROXY: "true" }).trustProxy, true);
});
