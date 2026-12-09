import { test } from "node:test";
import assert from "node:assert/strict";
import { createUrlSchema, updateUrlSchema, listUrlsSchema } from "../../src/validators/url.validator.js";

const create = (body) => createUrlSchema.body.safeParse(body);
const messages = (r) => r.error.issues.map((i) => i.message);

test("create: accepts url and trims it", () => {
  const r = create({ url: "  https://example.com/a  " });
  assert.equal(r.success, true);
  assert.equal(r.data.url, "https://example.com/a");
});

test("create: accepts custom short code", () => {
  assert.equal(create({ url: "https://a.com", shortCode: "my-link_1" }).success, true);
});

test("create: rejects bad urls", () => {
  for (const url of ["", "example.com", "ftp://a.com", "javascript:alert(1)", "https://user:pw@a.com", "https://a.com/" + "x".repeat(2100)]) {
    assert.equal(create({ url }).success, false, url.slice(0, 40));
  }
});

test("create: rejects non-string url / missing url", () => {
  assert.equal(create({}).success, false);
  assert.equal(create({ url: 5 }).success, false);
});

test("create: rejects bad short codes", () => {
  for (const shortCode of ["", "ab", "a b c", "a/b", "x".repeat(31), "../etc"]) {
    assert.equal(create({ url: "https://a.com", shortCode }).success, false, shortCode);
  }
});

test("create: rejects reserved short codes case-insensitively", () => {
  for (const shortCode of ["shorten", "Shorten", "HEALTH", "ready", "auth"]) {
    const r = create({ url: "https://a.com", shortCode });
    assert.equal(r.success, false, shortCode);
    assert.ok(messages(r).includes("This short code is reserved"));
  }
});

test("create: rejects unknown fields", () => {
  assert.equal(create({ url: "https://a.com", extra: 1 }).success, false);
});

test("update: only url allowed", () => {
  assert.equal(updateUrlSchema.body.safeParse({ url: "https://a.com" }).success, true);
  assert.equal(updateUrlSchema.body.safeParse({ url: "https://a.com", shortCode: "abc" }).success, false);
});

test("list: defaults", () => {
  const r = listUrlsSchema.query.safeParse({});
  assert.deepEqual(r.data, { page: 1, limit: 10, search: "" });
});

test("list: coerces strings and trims search", () => {
  const r = listUrlsSchema.query.safeParse({ page: "2", limit: "50", search: "  foo " });
  assert.deepEqual(r.data, { page: 2, limit: 50, search: "foo" });
});

test("list: rejects invalid pagination", () => {
  for (const q of [{ page: "0" }, { page: "abc" }, { page: "-1" }, { page: "1.5" }, { limit: "0" }, { limit: "101" }, { page: ["1", "2"] }, { search: ["a", "b"] }, { search: "x".repeat(101) }]) {
    assert.equal(listUrlsSchema.query.safeParse(q).success, false, JSON.stringify(q));
  }
});
