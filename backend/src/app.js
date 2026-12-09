import express from "express";
import cors from "cors";
import helmet from "helmet";

import config from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import urlRoutes from "./routes/url.routes.js";
import redirectRoutes from "./routes/redirect.routes.js";

import requestId from "./middleware/requestId.middleware.js";
import requestLogger from "./middleware/requestLogger.middleware.js";
import { requireTrustedOrigin } from "./middleware/auth.middleware.js";
import { shortenLimiter, redirectLimiter } from "./middleware/rateLimit.middleware.js";
import notFound from "./middleware/notFound.middleware.js";
import errorHandler from "./middleware/error.middleware.js";

const app = express();

// Behind a reverse proxy / load balancer, req.ip is the proxy's address unless
// told how many hops to trust. Rate limiting depends on a correct req.ip.
app.set("trust proxy", config.trustProxy);

app.use(requestId);
app.use(requestLogger);
app.use(helmet());

app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true, // lets the browser send the refresh-token cookie to /auth/*
    methods: ["GET", "HEAD", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
    exposedHeaders: ["X-Request-Id", "Retry-After", "RateLimit", "RateLimit-Policy"],
    maxAge: 600,
  })
);

// Health checks come first: no rate limit, no body parsing.
app.use(healthRoutes);

app.get("/", (req, res) => {
  res.json({ message: "URL Shortener API is running" });
});

app.use(express.json({ limit: "10kb" }));

// Refresh cookie: refuse unsafe requests that come from an unknown origin (CSRF).
app.use(requireTrustedOrigin);

app.use("/auth", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/auth", authRoutes);

// JSON API: responses depend on live data (click counts), so never cache them.
app.use("/shorten", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/shorten", shortenLimiter, urlRoutes);

// Public redirect: registered last so it cannot shadow any route above.
app.use("/", redirectLimiter, redirectRoutes);

// These must come after all valid routes.
app.use(notFound);
app.use(errorHandler);

export default app;
