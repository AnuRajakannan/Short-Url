import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { createClient, registerUser, startApp } from "./helpers.js";

const SECRET = new TextEncoder().encode(process.env.JWT_ACCESS_SECRET);
const decode = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[1], "base64url"));
const forge = (sub, { exp = "5m", key = SECRET } = {}) =>
  new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(sub).setIssuer("url-shortener").setAudience("url-shortener-api").setIssuedAt().setExpirationTime(exp).sign(key);

let app;
before(async () => { app = await startApp(); });
after(async () => { await app.close(); });
beforeEach(async () => { await app.reset(); });

// --- register / login / tokens -------------------------------------------

test("register returns a Bearer access token and sets an httpOnly refresh cookie", async () => {
  const c = createClient(app.base);
  const { email, res } = await registerUser(c);

  assert.equal(res.status, 201);
  assert.equal(res.json.user.email, email);
  assert.equal(res.json.user.passwordHash, undefined);
  assert.equal(res.json.tokenType, "Bearer");
  assert.equal(res.json.expiresIn, 900);
  assert.match(res.json.accessToken, /^[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.equal(res.json.refreshToken, undefined, "refresh token must NOT be in the JSON body");

  const cookie = res.setCookies.find((x) => x.startsWith("rt="));
  assert.ok(cookie, "refresh cookie set");
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.match(cookie, /Path=\/auth/);
  assert.equal(res.setCookies.some((x) => x.startsWith("sid=")), false);
});

test("access token claims: sub, iss, aud, 15 minute lifetime, unique jti", async () => {
  const c = createClient(app.base);
  const { res } = await registerUser(c);
  const claims = decode(res.json.accessToken);

  assert.equal(claims.sub, res.json.user.id);
  assert.equal(claims.iss, "url-shortener");
  assert.equal(claims.aud, "url-shortener-api");
  assert.equal(claims.exp - claims.iat, 900);
  assert.ok(claims.jti);
  assert.equal(claims.email, undefined, "no personal data in the token");
});

test("refresh token and password are stored hashed", async () => {
  const c = createClient(app.base);
  const { password } = await registerUser(c);

  const user = await app.prisma.user.findFirst();
  assert.ok(user.passwordHash.startsWith("scrypt:"));
  assert.ok(!user.passwordHash.includes(password));

  const row = await app.prisma.refreshToken.findFirst();
  assert.notEqual(row.tokenHash, c.cookies().rt);
  assert.equal(row.tokenHash.length, 64);
});

test("duplicate email -> 409 (case-insensitive)", async () => {
  const { email } = await registerUser(createClient(app.base));
  const res = await createClient(app.base).post("/auth/register", { email: email.toUpperCase(), password: "another password" });
  assert.equal(res.status, 409);
  assert.equal(res.json.code, "CONFLICT");
});

test("register validates email, password and unknown fields", async () => {
  const c = createClient(app.base);
  for (const body of [
    { email: "nope", password: "long enough pw" },
    { email: "a@b.com", password: "short" },
    { email: "a@b.com", password: "x".repeat(129) },
    { email: "a@b.com", password: "long enough pw", admin: true },
    {},
  ]) {
    const res = await c.post("/auth/register", body);
    assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(res.json.code, "VALIDATION_ERROR");
  }
});

test("login: wrong password and unknown email give the same generic 401 and no tokens", async () => {
  const { email } = await registerUser(createClient(app.base));
  const fresh = createClient(app.base);

  const wrongPw = await fresh.post("/auth/login", { email, password: "wrong password!" });
  const unknown = await fresh.post("/auth/login", { email: "ghost@example.com", password: "wrong password!" });

  assert.equal(wrongPw.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrongPw.json.message, unknown.json.message);
  assert.equal(wrongPw.json.accessToken, undefined);
  assert.equal(wrongPw.setCookies.length, 0);
});

test("login issues independent logins (separate token families)", async () => {
  const { email, password } = await registerUser(createClient(app.base));
  const other = createClient(app.base);
  const res = await other.post("/auth/login", { email: email.toUpperCase(), password });
  assert.equal(res.status, 200);
  assert.equal((await other.get("/auth/me")).json.user.email, email);

  const families = await app.prisma.refreshToken.findMany({ select: { familyId: true } });
  assert.equal(new Set(families.map((f) => f.familyId)).size, 2);
});

// --- bearer authentication -----------------------------------------------

test("protected routes need a valid Bearer token", async () => {
  const c = createClient(app.base);
  const { res } = await registerUser(c);
  const token = res.json.accessToken;

  assert.equal((await c.get("/auth/me", { auth: false })).status, 401);
  const none = await c.get("/auth/me", { auth: false });
  assert.match(none.headers.get("www-authenticate"), /^Bearer/);
  assert.equal(none.json.code, "UNAUTHENTICATED");

  for (const authorization of ["Basic abc", `Bearer`, `Bearer not-a-jwt`, `bearer ${token} extra`, token]) {
    const r = await c.get("/shorten", { auth: false, headers: { authorization } });
    assert.equal(r.status, 401, authorization.slice(0, 25));
  }

  assert.equal((await c.get("/shorten", { auth: false, headers: { authorization: `Bearer ${token}` } })).status, 200);
  assert.equal((await c.get("/shorten", { auth: false, headers: { authorization: `bearer ${token}` } })).status, 200);
});

test("expired, forged, wrong-key and alg:none tokens are rejected", async () => {
  const c = createClient(app.base);
  const { res } = await registerUser(c);
  const id = res.json.user.id;
  const get = (token) => c.get("/auth/me", { auth: false, headers: { authorization: `Bearer ${token}` } });

  const expired = await get(await forge(id, { exp: Math.floor(Date.now() / 1000) - 60 }));
  assert.equal(expired.status, 401);
  assert.equal(expired.json.code, "TOKEN_EXPIRED");

  const wrongKey = await get(await forge(id, { key: new TextEncoder().encode("a-completely-different-secret-value!!") }));
  assert.equal(wrongKey.status, 401);
  assert.equal(wrongKey.json.code, "INVALID_TOKEN");

  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const none = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: id, iss: "url-shortener", aud: "url-shortener-api", exp: Math.floor(Date.now() / 1000) + 300 })}.`;
  assert.equal((await get(none)).status, 401);

  const [h, p, s] = res.json.accessToken.split(".");
  const tampered = { ...decode(res.json.accessToken), sub: "someone-else" };
  assert.equal((await get(`${h}.${b64(tampered)}.${s}`)).status, 401);
});

test("a valid token for a deleted account is refused (401), not a 500", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  await app.prisma.user.deleteMany();

  assert.equal((await c.get("/auth/me")).status, 401);
  const create = await c.post("/shorten", { url: "https://example.com", shortCode: "ghost1" });
  assert.equal(create.status, 401);
  assert.equal(create.json.code, "UNAUTHENTICATED");
});

// --- refresh: rotation, reuse detection, expiry ---------------------------

test("refresh rotates the token: new access token, new cookie, old token retired", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  const oldRefresh = c.cookies().rt;
  const oldAccess = c.accessToken();

  const res = await c.post("/auth/refresh");
  assert.equal(res.status, 200);
  assert.equal(res.json.tokenType, "Bearer");
  assert.ok(res.json.user.email);
  assert.notEqual(res.json.accessToken, oldAccess);
  assert.notEqual(c.cookies().rt, oldRefresh);

  // the new access token works
  assert.equal((await c.get("/shorten")).status, 200);

  const rows = await app.prisma.refreshToken.findMany();
  assert.equal(rows.length, 2);
  assert.equal(rows.filter((r) => r.usedAt).length, 1);
});

test("refresh keeps working across many rotations in the same family", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  for (let i = 0; i < 5; i++) {
    assert.equal((await c.post("/auth/refresh")).status, 200, `rotation ${i}`);
  }
  const families = await app.prisma.refreshToken.findMany({ select: { familyId: true } });
  assert.equal(new Set(families.map((f) => f.familyId)).size, 1);
});

test("REUSE DETECTION: replaying a rotated token revokes the whole family", async () => {
  const victim = createClient(app.base);
  await registerUser(victim);
  const stolen = victim.cookies().rt;

  assert.equal((await victim.post("/auth/refresh")).status, 200); // legit rotation
  // pretend the rotation happened a minute ago (outside the grace window)
  await app.prisma.refreshToken.updateMany({ where: { usedAt: { not: null } }, data: { usedAt: new Date(Date.now() - 60_000) } });

  const thief = createClient(app.base);
  thief.setCookie("rt", stolen);
  const replay = await thief.post("/auth/refresh");
  assert.equal(replay.status, 401);
  assert.equal(replay.json.code, "INVALID_REFRESH_TOKEN");

  // the victim's current token is dead too: the login was revoked
  assert.equal((await victim.post("/auth/refresh")).status, 401);
  assert.equal(await app.prisma.refreshToken.count(), 0);
});

test("two tabs refreshing at the same instant both succeed (grace window)", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  const token = c.cookies().rt;

  const tab = () => { const t = createClient(app.base); t.setCookie("rt", token); return t.post("/auth/refresh"); };
  const results = await Promise.all([tab(), tab(), tab()]);

  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.ok(await app.prisma.refreshToken.count() >= 2);
});

test("missing, unknown or malformed refresh token -> 401 and the cookie is cleared", async () => {
  const c = createClient(app.base);
  const none = await c.post("/auth/refresh");
  assert.equal(none.status, 401);
  assert.equal(none.json.code, "INVALID_REFRESH_TOKEN");

  for (const value of ["garbage", "x".repeat(500), "%E0%A4%A"]) {
    const t = createClient(app.base);
    t.setCookie("rt", value);
    const res = await t.post("/auth/refresh");
    assert.equal(res.status, 401, value.slice(0, 20));
    assert.ok(res.setCookies.some((x) => x.startsWith("rt=") && /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(x)));
  }
});

test("expired refresh token -> 401 and its family is removed", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  await app.prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });

  assert.equal((await c.post("/auth/refresh")).status, 401);
  assert.equal(await app.prisma.refreshToken.count(), 0);
});

test("absolute lifetime: a login older than 30 days cannot refresh again", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  await app.prisma.refreshToken.updateMany({ data: { familyStartedAt: new Date(Date.now() - 31 * 86400_000) } });

  assert.equal((await c.post("/auth/refresh")).status, 401);
});

test("a refresh token cannot be used as an access token, nor the reverse", async () => {
  const c = createClient(app.base);
  const { res } = await registerUser(c);

  const asBearer = await c.get("/auth/me", { auth: false, headers: { authorization: `Bearer ${c.cookies().rt}` } });
  assert.equal(asBearer.status, 401);

  const t = createClient(app.base);
  t.setCookie("rt", res.json.accessToken);
  assert.equal((await t.post("/auth/refresh")).status, 401);
});

test("refresh endpoint: an access token alone (no cookie) cannot mint new tokens", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  c.clearCookies();
  assert.equal((await c.post("/auth/refresh")).status, 401);
});

// --- logout ---------------------------------------------------------------

test("logout revokes the refresh token family and clears the cookie", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  const refreshToken = c.cookies().rt;

  const out = await c.post("/auth/logout");
  assert.equal(out.status, 204);
  assert.equal(c.cookies().rt, undefined);
  assert.equal(await app.prisma.refreshToken.count(), 0);

  const replay = createClient(app.base);
  replay.setCookie("rt", refreshToken);
  assert.equal((await replay.post("/auth/refresh")).status, 401);
});

test("logout only ends THIS login, other devices stay signed in", async () => {
  const { email, password } = await registerUser(createClient(app.base));
  const phone = createClient(app.base);
  const laptop = createClient(app.base);
  await phone.post("/auth/login", { email, password });
  await laptop.post("/auth/login", { email, password });

  await phone.post("/auth/logout");
  assert.equal((await phone.post("/auth/refresh")).status, 401);
  assert.equal((await laptop.post("/auth/refresh")).status, 200);
});

test("logout is idempotent and works without cookies", async () => {
  const c = createClient(app.base);
  assert.equal((await c.post("/auth/logout")).status, 204);
  assert.equal((await c.post("/auth/logout")).status, 204);
});

test("access tokens are stateless: they stay valid until expiry even after logout (documented trade-off)", async () => {
  const c = createClient(app.base);
  await registerUser(c);
  await c.post("/auth/logout");
  assert.equal((await c.get("/auth/me")).status, 200); // token not revoked, expires in <= 15 min
});

// --- browser security -----------------------------------------------------

test("CSRF: unsafe request from an unknown Origin is refused (also /auth/refresh)", async () => {
  const evil = createClient(app.base, { origin: "https://evil.example" });
  for (const path of ["/auth/login", "/auth/refresh", "/auth/logout"]) {
    const res = await evil.post(path, {});
    assert.equal(res.status, 403, path);
    assert.equal(res.json.code, "FORBIDDEN_ORIGIN");
  }
  const ok = createClient(app.base, { origin: "http://localhost:5173" });
  assert.equal((await ok.post("/auth/login", { email: "a@b.com", password: "whatever12" })).status, 401);
});

test("CORS: allowed origin gets credentials + Authorization header allowed", async () => {
  const c = createClient(app.base);
  const good = await c.get("/health", { headers: { origin: "http://localhost:5173" } });
  assert.equal(good.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.equal(good.headers.get("access-control-allow-credentials"), "true");

  const pre = await c.request("OPTIONS", "/shorten", {
    headers: { origin: "http://localhost:5173", "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type" },
  });
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get("access-control-allow-headers"), /Authorization/i);

  const bad = await c.get("/health", { headers: { origin: "https://evil.example" } });
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
});
