// Operational error: something we expected and can describe to the client.
// Anything that is NOT an AppError is treated as a bug and answered with a 500.
export default class AppError extends Error {
  constructor(statusCode, message, { code, errors } = {}) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors; // optional [{ field, message }]
  }

  static badRequest(message, opts) {
    return new AppError(400, message, { code: "BAD_REQUEST", ...opts });
  }

  static notFound(message = "Not found", opts) {
    return new AppError(404, message, { code: "NOT_FOUND", ...opts });
  }

  static conflict(message, opts) {
    return new AppError(409, message, { code: "CONFLICT", ...opts });
  }

  static unavailable(message = "Service temporarily unavailable", opts) {
    return new AppError(503, message, { code: "SERVICE_UNAVAILABLE", ...opts });
  }
}
