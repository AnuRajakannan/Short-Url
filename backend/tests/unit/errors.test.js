import { test } from "node:test";
import assert from "node:assert/strict";
import AppError from "../../src/utils/AppError.js";
import errorHandler, { toHttpError } from "../../src/middleware/error.middleware.js";

test("AppError keeps status, message, code and field errors", () => {
  const e = new AppError(400, "Validation failed", { code: "VALIDATION_ERROR", errors: [{ field: "body.url", message: "bad" }] });
  const { status, body } = toHttpError(e);
  assert.equal(status, 400);
  assert.equal(body.message, "Validation failed");
  assert.deepEqual(body.errors, [{ field: "body.url", message: "bad" }]);
});

test("Prisma errors are translated", () => {
  assert.equal(toHttpError({ code: "P2002" }).status, 409);
  assert.equal(toHttpError({ code: "P2025" }).status, 404);
  for (const code of ["P1001", "P1002", "P1008", "P1017", "P2024"]) {
    assert.equal(toHttpError({ code }).status, 503, code);
  }
  assert.equal(toHttpError({ name: "PrismaClientInitializationError" }).status, 503);
});

test("body-parser errors are translated", () => {
  assert.equal(toHttpError({ type: "entity.parse.failed", status: 400, expose: true }).status, 400);
  assert.equal(toHttpError({ type: "entity.too.large", status: 413, expose: true }).status, 413);
  assert.equal(toHttpError({ type: "charset.unsupported", status: 415 }).status, 415);
});

test("unknown errors become a generic 500 without leaking details", () => {
  const { status, body } = toHttpError(new Error("password=hunter2 leaked in message"));
  assert.equal(status, 500);
  assert.equal(body.message, "Internal server error");
  assert.ok(!JSON.stringify(body).includes("hunter2"));
});

test("handler sends JSON with requestId and Retry-After on 503", () => {
  const headers = {};
  let sent;
  const res = {
    headersSent: false,
    setHeader: (k, v) => (headers[k] = v),
    status(code) { this.code = code; return this; },
    json(b) { sent = b; return this; },
  };
  errorHandler({ code: "P1001" }, { id: "req-1", method: "GET", path: "/x" }, res, () => {});
  assert.equal(res.code, 503);
  assert.equal(sent.requestId, "req-1");
  assert.equal(headers["Retry-After"], "5");
});
