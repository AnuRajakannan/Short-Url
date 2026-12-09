import "dotenv/config";
import { z } from "zod";

const toNumberOrBool = (value) => {
  if (value === undefined || value === "") return false;
  if (value === "true") return true;
  if (value === "false") return false;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : value; // hop count or "loopback" etc.
};

const positiveInt = (fallback) =>
  z.coerce.number().int().positive().default(fallback);

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

    // Public origin used to build shortUrl, e.g. https://sho.rt (no trailing slash).
    BASE_URL: z.string().url().optional(),
    // Comma-separated list of browser origins allowed by CORS.
    FRONTEND_URL: z.string().optional(),
    // Express "trust proxy": hop count (1), true/false, or a subnet name.
    TRUST_PROXY: z.string().optional(),

    // Per-IP limits per 15 minutes.
    RATE_LIMIT_READ: positiveInt(300),
    RATE_LIMIT_WRITE: positiveInt(100),
    RATE_LIMIT_REDIRECT: positiveInt(600),

    RATE_LIMIT_AUTH: positiveInt(10), // FAILED logins per IP per 15 minutes
    RATE_LIMIT_REGISTER: positiveInt(10), // registrations per IP per hour
    RATE_LIMIT_REFRESH: positiveInt(60), // token refreshes per IP per 15 minutes

    // HS256 signing key for access tokens: at least 32 random characters.
    //   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
    JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
    ACCESS_TOKEN_TTL_MINUTES: positiveInt(15),
    REFRESH_TOKEN_TTL_DAYS: positiveInt(7), // idle lifetime, renewed on every refresh
    REFRESH_TOKEN_MAX_DAYS: positiveInt(30), // absolute lifetime of a login
    // The refresh token lives in an httpOnly cookie. "none" is needed only when
    // the frontend and API are on different sites; it forces Secure cookies.
    COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),

    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
  })
  .superRefine((env, ctx) => {
    if (env.COOKIE_SAMESITE === "none" && env.NODE_ENV !== "production") {
      ctx.addIssue({ code: "custom", path: ["COOKIE_SAMESITE"], message: 'COOKIE_SAMESITE="none" requires NODE_ENV=production (HTTPS)' });
    }
    if (env.NODE_ENV === "production") {
      if (!env.BASE_URL) {
        ctx.addIssue({ code: "custom", path: ["BASE_URL"], message: "BASE_URL is required in production" });
      }
      if (!env.FRONTEND_URL) {
        ctx.addIssue({ code: "custom", path: ["FRONTEND_URL"], message: "FRONTEND_URL is required in production" });
      }
    }
  });

export const parseEnv = (raw) => {
  const result = schema.safeParse(raw);

  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  const env = result.data;
  const isProd = env.NODE_ENV === "production";

  return {
    nodeEnv: env.NODE_ENV,
    isProd,
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    baseUrl: env.BASE_URL?.replace(/\/+$/, ""),
    corsOrigins: (env.FRONTEND_URL ?? "http://localhost:5173")
      .split(",")
      .map((o) => o.trim().replace(/\/+$/, ""))
      .filter(Boolean),
    trustProxy: toNumberOrBool(env.TRUST_PROXY),
    rateLimit: {
      read: env.RATE_LIMIT_READ,
      write: env.RATE_LIMIT_WRITE,
      redirect: env.RATE_LIMIT_REDIRECT,
      auth: env.RATE_LIMIT_AUTH,
      register: env.RATE_LIMIT_REGISTER,
      refresh: env.RATE_LIMIT_REFRESH,
    },
    auth: {
      jwtSecret: env.JWT_ACCESS_SECRET,
      accessTtlSeconds: env.ACCESS_TOKEN_TTL_MINUTES * 60,
      refreshTtlMs: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
      refreshMaxMs: env.REFRESH_TOKEN_MAX_DAYS * 24 * 60 * 60 * 1000,
      // "__Secure-" prefix: browsers reject the cookie unless it is Secure.
      refreshCookieName: isProd ? "__Secure-rt" : "rt",
      // Sent only to /auth/*: the refresh token never travels with API calls.
      refreshCookiePath: "/auth",
      cookieSecure: isProd,
      cookieSameSite: env.COOKIE_SAMESITE,
    },
    logLevel: env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  };
};

// Fail fast: a misconfigured server should refuse to start, not misbehave later.
let config;
try {
  config = parseEnv(process.env);
} catch (error) {
  if (process.env.NODE_ENV === "test") {
    config = null; // unit tests import parseEnv directly
  } else {
    console.error(error.message);
    process.exit(1);
  }
}

export default config;
