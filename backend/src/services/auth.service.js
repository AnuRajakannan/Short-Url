import crypto from "node:crypto";
import config from "../config/env.js";
import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import { signAccessToken } from "../utils/jwt.js";
import logger from "../utils/logger.js";
import { DUMMY_HASH, hashPassword, verifyPassword } from "../utils/password.js";

// Two tabs can refresh with the same token at the same moment. A token used
// less than this long ago is not treated as theft.
const REUSE_GRACE_MS = 10_000;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const publicUser = ({ id, email, createdAt }) => ({ id, email, createdAt });

const invalidRefresh = () =>
  new AppError(401, "Invalid or expired refresh token", { code: "INVALID_REFRESH_TOKEN" });

// Stores a new refresh token in a family and returns the raw value (shown once).
const createRefreshToken = async ({ userId, familyId = crypto.randomUUID(), familyStartedAt = new Date() }) => {
  const token = crypto.randomBytes(32).toString("base64url"); // 256 bits
  const expiresAt = new Date(
    Math.min(Date.now() + config.auth.refreshTtlMs, familyStartedAt.getTime() + config.auth.refreshMaxMs)
  );

  await prisma.refreshToken.create({
    data: { tokenHash: hashToken(token), familyId, userId, expiresAt, familyStartedAt },
  });

  return { token, expiresAt };
};

const buildSession = async (user, refresh) => ({
  user: publicUser(user),
  accessToken: await signAccessToken(user.id),
  expiresIn: config.auth.accessTtlSeconds,
  refreshToken: refresh.token,
  refreshExpiresAt: refresh.expiresAt,
});

export const register = async ({ email, password }) => {
  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await prisma.user.create({ data: { email, passwordHash } });
  } catch (error) {
    if (error?.code === "P2002") {
      throw AppError.conflict("An account with this email already exists");
    }
    throw error;
  }

  return buildSession(user, await createRefreshToken({ userId: user.id }));
};

export const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always run one hash verification, found or not (timing side channel).
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !valid) {
    throw new AppError(401, "Invalid email or password", { code: "INVALID_CREDENTIALS" });
  }

  return buildSession(user, await createRefreshToken({ userId: user.id }));
};

// Rotation: the presented token is retired and a new one (same family) issued.
export const refresh = async (presented) => {
  if (!presented) throw invalidRefresh();

  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(presented) },
    include: { user: true },
  });

  if (!record) throw invalidRefresh();

  const now = Date.now();
  const lifetimeOver =
    record.expiresAt.getTime() <= now ||
    record.familyStartedAt.getTime() + config.auth.refreshMaxMs <= now;

  if (lifetimeOver) {
    await prisma.refreshToken.deleteMany({ where: { familyId: record.familyId } });
    throw invalidRefresh();
  }

  // Claim the token atomically: if two requests race, only one gets count = 1.
  const claimed = await prisma.refreshToken.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  if (claimed.count === 0) {
    const current = await prisma.refreshToken.findUnique({ where: { id: record.id } });
    const recentlyUsed = current?.usedAt && now - current.usedAt.getTime() <= REUSE_GRACE_MS;

    if (!recentlyUsed) {
      // An old token came back: someone is replaying a stolen copy. Kill the
      // whole login so neither the thief nor the victim keeps access.
      await prisma.refreshToken.deleteMany({ where: { familyId: record.familyId } });
      logger.warn("refresh token reuse detected: family revoked", {
        userId: record.userId,
        familyId: record.familyId,
      });
      throw invalidRefresh();
    }
  }

  const next = await createRefreshToken({
    userId: record.userId,
    familyId: record.familyId,
    familyStartedAt: record.familyStartedAt,
  });

  return buildSession(record.user, next);
};

// Ends the login (the whole token family). Idempotent.
export const logout = async (presented) => {
  if (!presented) return;

  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(presented) },
    select: { familyId: true },
  });

  if (record) {
    await prisma.refreshToken.deleteMany({ where: { familyId: record.familyId } });
  }
};

export const getUserById = async (id) => {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError(401, "Account no longer exists", { code: "UNAUTHENTICATED" });
  }

  return publicUser(user);
};

export const deleteExpiredRefreshTokens = () =>
  prisma.refreshToken.deleteMany({ where: { expiresAt: { lte: new Date() } } });
