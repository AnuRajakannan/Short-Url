import config from "../config/env.js";
import AppError from "../utils/AppError.js";
import { parseCookies } from "../utils/cookies.js";
import { verifyAccessToken } from "../utils/jwt.js";

const BEARER = /^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i;

// Stateless: verifies the JWT signature + expiry, no database lookup.
// A deleted account is caught when its data is touched (foreign key -> 401).
export const requireAuth = async (req, res, next) => {
  const match = BEARER.exec(req.get("authorization") ?? "");

  if (!match) {
    res.setHeader("WWW-Authenticate", 'Bearer realm="api"');
    throw new AppError(401, "Authentication required", { code: "UNAUTHENTICATED" });
  }

  try {
    req.user = { id: await verifyAccessToken(match[1]) };
  } catch (error) {
    res.setHeader("WWW-Authenticate", `Bearer error="invalid_token"`);
    throw error;
  }

  next();
};

export const getRefreshToken = (req) =>
  parseCookies(req.headers.cookie)[config.auth.refreshCookieName];

export const refreshCookieOptions = () => ({
  httpOnly: true, // page scripts can never read it
  secure: config.auth.cookieSecure,
  sameSite: config.auth.cookieSameSite,
  path: config.auth.refreshCookiePath,
});

// The refresh cookie is the only cookie-authenticated endpoint family, so
// unsafe requests from an unknown browser origin are refused (CSRF). Requests
// without Origin (curl, mobile apps) cannot ride a victim's browser cookies.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const requireTrustedOrigin = (req, res, next) => {
  const origin = req.get("origin");

  if (SAFE_METHODS.has(req.method) || !origin) return next();

  if (!config.corsOrigins.includes(origin.replace(/\/+$/, ""))) {
    throw new AppError(403, "Request origin not allowed", { code: "FORBIDDEN_ORIGIN" });
  }
  next();
};
