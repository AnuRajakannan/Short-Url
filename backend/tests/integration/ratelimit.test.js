import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// Each test file runs in its own process, so these limits only affect this file.
process.env.RATE_LIMIT_AUTH = "3";
process.env.RATE_LIMIT_REGISTER = "2";
process.env.RATE_LIMIT_WRITE = "3";

const { createClient, registerUser, startApp } = await import("./helpers.js");

let app;
before(async () => { app = await startApp(); await app.reset(); });
after(async () => { await app.close(); });

test("failed logins are limited (429 JSON + Retry-After); successful ones are not counted", async () => {
  const c = createClient(app.base);
  const { email, password } = await registerUser(c);

  // Successful logins never consume the budget
  for (let i = 0; i < 5; i++) {
    assert.equal((await createClient(app.base).post("/auth/login", { email, password })).status, 200);
  }

  const attacker = createClient(app.base);
  const statuses = [];
  for (let i = 0; i < 5; i++) {
    statuses.push((await attacker.post("/auth/login", { email, password: "wrong-password" })).status);
  }
  assert.deepEqual(statuses, [401, 401, 401, 429, 429]);

  const blocked = await attacker.post("/auth/login", { email, password: "wrong-password" });
  assert.equal(blocked.json.code, "RATE_LIMITED");
  assert.ok(blocked.headers.get("retry-after"));

  // Even the correct password is refused while blocked: that is the point.
  assert.equal((await attacker.post("/auth/login", { email, password })).status, 429);
});

test("registrations are limited per IP", async () => {
  const statuses = [];
  for (let i = 0; i < 3; i++) {
    const { res } = await registerUser(createClient(app.base));
    statuses.push(res.status);
  }
  // one registration happened in the previous test (limit 2 per hour)
  assert.ok(statuses.includes(429), statuses.join(","));
});
