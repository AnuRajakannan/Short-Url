import config from "./src/config/env.js"; // validates env first: fail fast
import app from "./src/app.js";
import prisma from "./src/config/prisma.js";
import { deleteExpiredRefreshTokens } from "./src/services/auth.service.js";
import logger from "./src/utils/logger.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server;
let shuttingDown = false;

const shutdown = async (reason, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info("shutting down", { reason });

  // Last resort: never hang forever on a stuck connection.
  setTimeout(() => {
    logger.error("forced shutdown after timeout");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  try {
    if (server) {
      // Stop accepting new connections, let in-flight requests finish.
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeIdleConnections?.();
      });
    }
    await prisma.$disconnect();
  } catch (error) {
    logger.error("error during shutdown", { err: error });
    exitCode = 1;
  }

  process.exit(exitCode);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// A programming error or a rejected promise nobody handled leaves the process
// in an unknown state: log it, then restart cleanly (the process manager
// brings it back).
process.on("unhandledRejection", (reason) => {
  logger.error("unhandled promise rejection", { err: reason });
  shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  logger.error("uncaught exception", { err: error });
  shutdown("uncaughtException", 1);
});

const start = async () => {
  try {
    await prisma.$connect();
    logger.info("PostgreSQL connected");

    // Expired refresh tokens are useless; purge them hourly (and once at startup).
    const purge = () =>
      deleteExpiredRefreshTokens().catch((error) => logger.warn("refresh token cleanup failed", { err: error }));
    purge();
    setInterval(purge, 60 * 60 * 1000).unref();

    server = app.listen(config.port, () => {
      logger.info("server listening", {
        port: config.port,
        env: config.nodeEnv,
        baseUrl: config.baseUrl,
      });
    });

    // Must exceed typical load balancer idle timeouts (60s) to avoid 502s.
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 66_000;
    server.requestTimeout = 30_000;

    server.on("error", (error) => {
      logger.error("server error", { err: error });
      shutdown("serverError", 1);
    });
  } catch (error) {
    logger.error("unable to start server", { err: error });
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  }
};

start();
