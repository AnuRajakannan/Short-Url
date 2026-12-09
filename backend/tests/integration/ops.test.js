import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createClient, startApp } from "./helpers.js";

let app;
before(async () => { app = await startApp(); });
after(async () => { await app.close(); });

test("/health and /ready", async () => {
  const c = createClient(app.base);
  const health = await c.get("/health");
  assert.equal(health.status, 200);
  assert.equal(health.json.status, "ok");

  const ready = await c.get("/ready");
  assert.equal(ready.status, 200);
  assert.equal(ready.json.status, "ready");
});

test("every response carries X-Request-Id; a safe incoming one is reused", async () => {
  const c = createClient(app.base);
  const a = await c.get("/");
  assert.match(a.headers.get("x-request-id"), /^[0-9a-f-]{36}$/);

  const b = await c.get("/", { headers: { "x-request-id": "trace-abc-12345" } });
  assert.equal(b.headers.get("x-request-id"), "trace-abc-12345");

  const c2 = await c.get("/", { headers: { "x-request-id": "bad id with spaces!!" } });
  assert.notEqual(c2.headers.get("x-request-id"), "bad id with spaces!!");
});

test("unknown routes -> JSON 404 with requestId; security headers present", async () => {
  const c = createClient(app.base);
  const res = await c.get("/no/such/route");
  assert.equal(res.status, 404);
  assert.equal(res.json.code, "NOT_FOUND");
  assert.ok(res.json.requestId);
  assert.equal(res.headers.get("x-powered-by"), null);
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
});

test("error responses never leak internals", async () => {
  const c = createClient(app.base);
  const res = await c.request("POST", "/auth/login", { raw: "{broken" });
  assert.equal(res.status, 400);
  assert.ok(!/at .*\.js|node_modules|prisma/i.test(res.text));
});
