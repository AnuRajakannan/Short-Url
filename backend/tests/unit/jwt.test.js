import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";

process.env.JWT_ACCESS_SECRET = "unit-test-secret-unit-test-secret-1234";
process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/db";
process.env.NODE_ENV = "test";

const { signAccessToken, verifyAccessToken } = await import("../../src/utils/jwt.js");

const secret = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET);
const forge = (claims = {}, { exp = "5m", iss = "url-shortener", aud = "url-shortener-api", key = secret } = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: "HS256" }).setSubject("user-1").setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);

const rejects = (token, code) =>
  assert.rejects(verifyAccessToken(token), (e) => e.statusCode === 401 && e.code === code);

test("sign then verify returns the user id", async () => {
  assert.equal(await verifyAccessToken(await signAccessToken("user-42")), "user-42");
});

test("tokens are unique per call (jti)", async () => {
  assert.notEqual(await signAccessToken("u"), await signAccessToken("u"));
});

test("expired token -> TOKEN_EXPIRED", async () => {
  await rejects(await forge({}, { exp: Math.floor(Date.now() / 1000) - 60 }), "TOKEN_EXPIRED");
});

test("wrong key, issuer, audience, garbage -> INVALID_TOKEN", async () => {
  await rejects(await forge({}, { key: new TextEncoder().encode("another-secret-another-secret-another!") }), "INVALID_TOKEN");
  await rejects(await forge({}, { iss: "evil" }), "INVALID_TOKEN");
  await rejects(await forge({}, { aud: "other-api" }), "INVALID_TOKEN");
  await rejects("not.a.jwt", "INVALID_TOKEN");
  await rejects("", "INVALID_TOKEN");
});

test('"alg: none" tokens are rejected', async () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const none = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "user-1", iss: "url-shortener", aud: "url-shortener-api", exp: Math.floor(Date.now() / 1000) + 300 })}.`;
  await rejects(none, "INVALID_TOKEN");
});

test("token without subject is rejected", async () => {
  const noSub = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setIssuer("url-shortener").setAudience("url-shortener-api").setExpirationTime("5m").sign(secret);
  await rejects(noSub, "INVALID_TOKEN");
});

test("tampered payload fails signature check", async () => {
  const [h, p, s] = (await signAccessToken("victim")).split(".");
  const payload = JSON.parse(Buffer.from(p, "base64url"));
  payload.sub = "admin";
  await rejects(`${h}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${s}`, "INVALID_TOKEN");
});
