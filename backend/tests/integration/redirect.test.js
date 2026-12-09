import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createClient, registerUser, startApp } from "./helpers.js";

let app;
before(async () => { app = await startApp(); });
after(async () => { await app.close(); });
beforeEach(async () => { await app.reset(); });

const setup = async (code = "redir1", url = "https://example.com/target") => {
  const owner = createClient(app.base);
  await registerUser(owner);
  await owner.post("/shorten", { url, shortCode: code });
  return owner;
};

test("redirect is public: 302, Location, no-store, counts the click", async () => {
  const owner = await setup();
  const anon = createClient(app.base); // no cookie

  const res = await anon.get("/redir1");
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "https://example.com/target");
  assert.equal(res.headers.get("cache-control"), "no-store");

  const stats = (await owner.get("/shorten/redir1/stats")).json;
  assert.equal(stats.accessCount, 1);
  assert.ok(stats.lastAccessedAt);
});

test("a click updates lastAccessedAt but NOT updatedAt", async () => {
  const owner = await setup();
  const before = (await owner.get("/shorten/redir1")).json;
  await new Promise((r) => setTimeout(r, 20));
  await owner.get("/redir1");
  const after = (await owner.get("/shorten/redir1")).json;

  assert.equal(after.updatedAt, before.updatedAt);
  assert.ok(new Date(after.lastAccessedAt) >= new Date(before.createdAt));
  // stored as UTC: must be "now" (not hours off)
  assert.ok(Math.abs(Date.now() - new Date(after.lastAccessedAt)) < 60_000);
});

test("editing the URL changes updatedAt and the redirect target", async () => {
  const owner = await setup();
  const before = (await owner.get("/shorten/redir1")).json;
  await new Promise((r) => setTimeout(r, 20));
  await owner.put("/shorten/redir1", { url: "https://example.org/changed" });
  const after = (await owner.get("/shorten/redir1")).json;
  assert.notEqual(after.updatedAt, before.updatedAt);
  assert.equal((await owner.get("/redir1")).headers.get("location"), "https://example.org/changed");
});

test("HEAD requests do not count as visits", async () => {
  const owner = await setup();
  const res = await owner.head("/redir1");
  assert.equal(res.status, 302);
  assert.equal((await owner.get("/shorten/redir1/stats")).json.accessCount, 0);
});

test("unknown and malformed codes -> 404 JSON", async () => {
  const c = createClient(app.base);
  for (const path of ["/nope-nothing", "/ab", "/a%20b", "/x.php"]) {
    const res = await c.get(path);
    assert.equal(res.status, 404, path);
    assert.equal(res.json.code, "NOT_FOUND");
  }
});

test("concurrent clicks are all counted (atomic increment)", async () => {
  const owner = await setup();
  await Promise.all(Array.from({ length: 25 }, () => owner.get("/redir1")));
  assert.equal((await owner.get("/shorten/redir1/stats")).json.accessCount, 25);
});

test("clicking while the URL is deleted never produces a 500", async () => {
  const owner = await setup();
  const results = await Promise.all([
    ...Array.from({ length: 20 }, () => owner.get("/redir1")),
    owner.del("/shorten/redir1"),
  ]);
  const statuses = results.map((r) => r.status);
  assert.ok(statuses.every((s) => [302, 404, 204].includes(s)), statuses.join(","));
  assert.ok(statuses.includes(204));
});

test("legacy URLs (no owner) still redirect but nobody can manage them", async () => {
  await app.prisma.url.create({ data: { url: "https://example.com/legacy", shortCode: "legacy1" } });

  const anon = createClient(app.base);
  assert.equal((await anon.get("/legacy1")).headers.get("location"), "https://example.com/legacy");

  const user = createClient(app.base);
  await registerUser(user);
  assert.equal((await user.get("/shorten/legacy1")).status, 404);
  assert.equal((await user.get("/shorten")).json.pagination.total, 0);
});

test("never redirects to a non-http(s) target, even if the row was written directly", async () => {
  await app.prisma.url.create({ data: { url: "javascript:alert(1)", shortCode: "evil1" } });
  const res = await createClient(app.base).get("/evil1");
  assert.equal(res.status, 404);
});
