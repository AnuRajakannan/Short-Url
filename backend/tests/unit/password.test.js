import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../../src/utils/password.js";
import { parseCookies } from "../../src/utils/cookies.js";

test("hash is salted, never contains the password, and verifies", async () => {
  const a = await hashPassword("s3cret-password");
  const b = await hashPassword("s3cret-password");
  assert.notEqual(a, b); // different salts
  assert.ok(!a.includes("s3cret"));
  assert.equal(await verifyPassword("s3cret-password", a), true);
  assert.equal(await verifyPassword("S3cret-password", a), false);
});

test("verify rejects malformed stored hashes instead of throwing", async () => {
  for (const stored of ["", "plain", "scrypt:", "bcrypt:aa:bb", undefined, null]) {
    assert.equal(await verifyPassword("x", stored), false, String(stored));
  }
});

test("cookie parser handles normal, empty and malformed headers", () => {
  assert.deepEqual(parseCookies("a=1; b=two; c="), { a: "1", b: "two", c: "" });
  assert.deepEqual(parseCookies(""), {});
  assert.deepEqual(parseCookies(undefined), {});
  assert.deepEqual(parseCookies("sid=%E0%A4%A"), { sid: "" }); // bad escape, no throw
  assert.equal(parseCookies("x=a=b").x, "a=b");
});
