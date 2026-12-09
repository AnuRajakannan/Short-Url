import rateLimit from "express-rate-limit";
import config from "../config/env.js";

const WINDOW_MS = 15 * 60 * 1000;

const createLimiter = (limit, { windowMs = WINDOW_MS, ...options } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => req.method === "OPTIONS",
    // JSON body so API clients can parse it like every other error.
    handler: (req, res) => {
      res.status(429).json({
        message: "Too many requests, please try again later.",
        code: "RATE_LIMITED",
        requestId: req.id,
      });
    },
    ...options,
  });

const readLimiter = createLimiter(config.rateLimit.read);
const writeLimiter = createLimiter(config.rateLimit.write);

// Reads and writes get separate budgets so browsing never starves creating.
export const shortenLimiter = (req, res, next) =>
  (["GET", "HEAD"].includes(req.method) ? readLimiter : writeLimiter)(req, res, next);

// Public hot path, separate budget.
export const redirectLimiter = createLimiter(config.rateLimit.redirect);

// Brute-force protection. Logins: only FAILED attempts count, so normal users
// are never blocked. Registrations: every attempt counts (stops account spam).
export const loginLimiter = createLimiter(config.rateLimit.auth, {
  skipSuccessfulRequests: true,
});
export const registerLimiter = createLimiter(config.rateLimit.register, {
  windowMs: 60 * 60 * 1000,
});

// Refresh is called on page load and every ~15 minutes: generous, but bounded.
export const refreshLimiter = createLimiter(config.rateLimit.refresh);
