import { test } from "node:test";
import assert from "node:assert/strict";
import generateShortCode, { GENERATED_CODE_LENGTH } from "../../src/utils/generateShortCode.js";
import { SHORT_CODE_PATTERN, isReservedShortCode } from "../../src/constants/reservedCodes.js";

test("generated codes are alphanumeric, fixed length and valid short codes", () => {
  for (let i = 0; i < 2000; i++) {
    const code = generateShortCode();
    assert.equal(code.length, GENERATED_CODE_LENGTH);
    assert.match(code, /^[A-Za-z0-9]+$/);
    assert.match(code, SHORT_CODE_PATTERN);
    assert.equal(isReservedShortCode(code), false);
  }
});

test("generated codes do not collide in a large sample", () => {
  const seen = new Set(Array.from({ length: 20000 }, generateShortCode));
  assert.equal(seen.size, 20000);
});
