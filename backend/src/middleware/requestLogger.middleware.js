import logger from "../utils/logger.js";

const SKIP = new Set(["/health", "/ready"]);

const requestLogger = (req, res, next) => {
  if (SKIP.has(req.path)) return next();

  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";

    logger[level]("request", {
      requestId: req.id,
      method: req.method,
      // path only: query strings can contain search terms
      path: req.originalUrl.split("?")[0],
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      ip: req.ip,
    });
  });

  next();
};

export default requestLogger;
