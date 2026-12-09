import express from "express";
import prisma from "../config/prisma.js";
import logger from "../utils/logger.js";

const router = express.Router();

// Liveness: the process is up. Never touches dependencies.
router.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", uptime: Math.round(process.uptime()) });
});

// Readiness: can we serve traffic (database reachable)? Load balancers use this.
router.get("/ready", async (req, res) => {
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("database ping timed out")), 2000)
      ),
    ]);
    res.status(200).json({ status: "ready" });
  } catch (error) {
    logger.error("readiness check failed", { err: error });
    res.status(503).json({ status: "unavailable" });
  }
});

export default router;
