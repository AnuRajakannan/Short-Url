import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

// Prisma error codes we can translate. https://pris.ly/d/prisma-error-codes
const DB_UNAVAILABLE = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);

// Turn ANY thrown value into { status, body }. Pure function: easy to unit test.
export const toHttpError = (error) => {
  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      body: { message: error.message, code: error.code, errors: error.errors },
    };
  }

  // Prisma
  if (error?.code === "P2002") {
    return { status: 409, body: { message: "Short code already exists", code: "CONFLICT" } };
  }
  if (error?.code === "P2003") {
    // Foreign key: the user in a still-valid access token no longer exists.
    return { status: 401, body: { message: "Account no longer exists", code: "UNAUTHENTICATED" } };
  }
  if (error?.code === "P2025") {
    return { status: 404, body: { message: "Short URL not found", code: "NOT_FOUND" } };
  }
  if (DB_UNAVAILABLE.has(error?.code) || error?.name === "PrismaClientInitializationError") {
    return {
      status: 503,
      body: { message: "Service temporarily unavailable. Please retry shortly.", code: "SERVICE_UNAVAILABLE" },
    };
  }

  // body-parser / http-errors (invalid JSON, payload too large, bad charset…)
  switch (error?.type) {
    case "entity.parse.failed":
      return { status: 400, body: { message: "Request body contains invalid JSON", code: "INVALID_JSON" } };
    case "entity.too.large":
      return { status: 413, body: { message: "Request body is too large", code: "PAYLOAD_TOO_LARGE" } };
    case "encoding.unsupported":
    case "charset.unsupported":
      return { status: 415, body: { message: "Unsupported encoding", code: "UNSUPPORTED_MEDIA_TYPE" } };
  }
  if (error?.expose && error.status >= 400 && error.status < 500) {
    return { status: error.status, body: { message: error.message, code: "BAD_REQUEST" } };
  }

  // Unknown: a bug. Never leak internals.
  return { status: 500, body: { message: "Internal server error", code: "INTERNAL_ERROR" } };
};

// Express recognises error handlers by their 4 arguments: keep `next`.
// eslint-disable-next-line no-unused-vars
const errorHandler = (error, req, res, next) => {
  const { status, body } = toHttpError(error);

  if (status >= 500) {
    logger.error("unhandled error", { requestId: req.id, method: req.method, path: req.path, err: error });
  }

  if (res.headersSent) {
    return req.socket?.destroy(); // can't send JSON mid-response; close the connection
  }

  if (status === 503) res.setHeader("Retry-After", "5");

  res.status(status).json({ ...body, requestId: req.id });
};

export default errorHandler;
