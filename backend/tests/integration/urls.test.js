import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createClient, registerUser, startApp } from "./helpers.js";

const BASE = process.env.BASE_URL; // set by scripts/run-integration-tests.js
let app;
before(async () => { app = await startApp(); });
after(async () => { await app.close(); });
beforeEach(async () => { await app.reset(); });

const loggedIn = async () => {
  const c = createClient(app.base);
  await registerUser(c);
  return c;
};

test("every URL-management route requires login", async () => {
  const c = createClient(app.base);
  const calls = [
    c.post("/shorten", { url: "https://example.com" }),
    c.get("/shorten"),
    c.get("/shorten/abc"),
    c.get("/shorten/abc/stats"),
    c.put("/shorten/abc", { url: "https://example.com" }),
    c.del("/shorten/abc"),
  ];
  for (const res of await Promise.all(calls)) {
    assert.equal(res.status, 401);
    assert.equal(res.json.code, "UNAUTHENTICATED");
  }
});

test("create: custom code, generated code, shortUrl, no owner leak", async () => {
  const c = await loggedIn();

  const custom = await c.post("/shorten", { url: " https://example.com/a ", shortCode: "my-link" });
  assert.equal(custom.status, 201);
  assert.equal(custom.json.url, "https://example.com/a");
  assert.equal(custom.json.shortCode, "my-link");
  assert.equal(custom.json.shortUrl, `${BASE}/my-link`);
  assert.equal(custom.json.accessCount, 0);
  assert.equal(custom.json.lastAccessedAt, null);
  assert.equal(custom.json.userId, undefined);
  assert.equal(custom.headers.get("location"), `${BASE}/my-link`);

  const auto = await c.post("/shorten", { url: "https://example.com/b" });
  assert.equal(auto.status, 201);
  assert.match(auto.json.shortCode, /^[A-Za-z0-9]{8}$/);
});

test("create: duplicate code -> 409, even across users", async () => {
  const a = await loggedIn();
  const b = await loggedIn();
  assert.equal((await a.post("/shorten", { url: "https://example.com", shortCode: "taken1" })).status, 201);
  const res = await b.post("/shorten", { url: "https://example.org", shortCode: "taken1" });
  assert.equal(res.status, 409);
  assert.equal(res.json.message, "Short code already exists");
});

test("create: validation errors list each field", async () => {
  const c = await loggedIn();
  const res = await c.post("/shorten", { url: "ftp://x.com", shortCode: "ab", extra: 1 });
  assert.equal(res.status, 400);
  const fields = res.json.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ["body.extra", "body.shortCode", "body.url"]);

  for (const shortCode of ["shorten", "Auth", "health", "ready"]) {
    const r = await c.post("/shorten", { url: "https://example.com", shortCode });
    assert.equal(r.status, 400, shortCode);
  }
  assert.equal((await c.post("/shorten", { url: "https://user:pw@example.com" })).status, 400);
});

test("create: refuses links back to this service", async () => {
  const c = await loggedIn();
  const res = await c.post("/shorten", { url: `${app.base}/abc` });
  assert.equal(res.status, 400);
  assert.equal(res.json.errors[0].field, "body.url");
});

test("bad bodies: invalid JSON, wrong content type, too large", async () => {
  const c = await loggedIn();
  const bad = await c.request("POST", "/shorten", { raw: "{nope" });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.code, "INVALID_JSON");

  const text = await c.request("POST", "/shorten", { raw: "url=x", headers: { "content-type": "text/plain" } });
  assert.equal(text.status, 400);

  const big = await c.request("POST", "/shorten", { raw: JSON.stringify({ url: "https://a.com/" + "x".repeat(11000) }) });
  assert.equal(big.status, 413);
});

test("list: only my URLs, newest first, paginated, searchable", async () => {
  const me = await loggedIn();
  const other = await loggedIn();
  for (let i = 1; i <= 5; i++) {
    await me.post("/shorten", { url: `https://example.com/${i}`, shortCode: `mine${i}` });
  }
  await other.post("/shorten", { url: "https://example.com/secret", shortCode: "theirs1" });

  const page1 = await me.get("/shorten?page=1&limit=2");
  assert.equal(page1.status, 200);
  assert.deepEqual(page1.json.pagination, { total: 5, page: 1, limit: 2, totalPages: 3 });
  assert.deepEqual(page1.json.urls.map((u) => u.shortCode), ["mine5", "mine4"]);
  assert.ok(page1.json.urls.every((u) => u.shortUrl && u.userId === undefined));

  const page3 = await me.get("/shorten?page=3&limit=2");
  assert.deepEqual(page3.json.urls.map((u) => u.shortCode), ["mine1"]);

  const search = await me.get("/shorten?search=MINE3");
  assert.deepEqual(search.json.urls.map((u) => u.shortCode), ["mine3"]);

  assert.equal((await me.get("/shorten?search=theirs")).json.pagination.total, 0);
});

test("list: invalid pagination is a 400, not a silent default", async () => {
  const c = await loggedIn();
  for (const q of ["page=0", "page=abc", "limit=0", "limit=101", "page=1.5", "page=1&page=2"]) {
    const res = await c.get(`/shorten?${q}`);
    assert.equal(res.status, 400, q);
  }
});

test("get / stats / update / delete work for the owner", async () => {
  const c = await loggedIn();
  await c.post("/shorten", { url: "https://example.com/old", shortCode: "own1" });

  assert.equal((await c.get("/shorten/own1")).json.shortUrl, `${BASE}/own1`);

  const stats = await c.get("/shorten/own1/stats");
  assert.equal(stats.status, 200);
  assert.equal(stats.json.accessCount, 0);
  assert.equal(stats.json.lastAccessedAt, null);

  const upd = await c.put("/shorten/own1", { url: "https://example.com/new" });
  assert.equal(upd.status, 200);
  assert.equal(upd.json.url, "https://example.com/new");
  assert.equal(upd.json.shortUrl, `${BASE}/own1`);

  assert.equal((await c.put("/shorten/own1", { url: "https://a.com", shortCode: "zzz" })).status, 400);

  assert.equal((await c.del("/shorten/own1")).status, 204);
  assert.equal((await c.get("/shorten/own1")).status, 404);
  assert.equal((await c.del("/shorten/own1")).status, 404);
});

test("ownership: another user's URL looks like it does not exist", async () => {
  const owner = await loggedIn();
  const intruder = await loggedIn();
  await owner.post("/shorten", { url: "https://example.com/private", shortCode: "priv1" });

  assert.equal((await intruder.get("/shorten/priv1")).status, 404);
  assert.equal((await intruder.get("/shorten/priv1/stats")).status, 404);
  assert.equal((await intruder.put("/shorten/priv1", { url: "https://evil.com" })).status, 404);
  assert.equal((await intruder.del("/shorten/priv1")).status, 404);

  const still = await owner.get("/shorten/priv1");
  assert.equal(still.json.url, "https://example.com/private");
});

test("malformed short codes are 404 without hitting the database", async () => {
  const c = await loggedIn();
  for (const code of ["a%20b", "ab", "x".repeat(31), "a.b"]) {
    assert.equal((await c.get(`/shorten/${code}`)).status, 404, code);
  }
});

test("deleting a user removes their URLs and refresh tokens (cascade)", async () => {
  const c = await loggedIn();
  await c.post("/shorten", { url: "https://example.com", shortCode: "casc1" });
  await app.prisma.user.deleteMany();
  assert.equal(await app.prisma.url.count(), 0);
  assert.equal(await app.prisma.refreshToken.count(), 0);
});
