import crypto from "node:crypto";
import { SignJWT, jwtVerify, errors } from "jose";
import config from "../config/env.js";
import AppError from "./AppError.js";

const ISSUER = "url-shortener";
const AUDIENCE = "url-shortener-api";
const ALGORITHM = "HS256";

const key = () => new TextEncoder().encode(config.auth.jwtSecret);

// Short-lived, stateless access token. Claims: sub (user id), iat, exp, jti, iss, aud.
export const signAccessToken = (userId) =>
  new SignJWT({})
    .setProtectedHeader({ alg: ALGORITHM, typ: "JWT" })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${config.auth.accessTtlSeconds}s`)
    .sign(key());

// Returns the user id, or throws a 401 AppError.
export const verifyAccessToken = async (token) => {
  try {
    const { payload } = await jwtVerify(token, key(), {
      algorithms: [ALGORITHM], // pins the algorithm: blocks "alg: none" and RS/HS confusion
      issuer: ISSUER,
      audience: AUDIENCE,
      clockTolerance: 5,
    });

    if (!payload.sub) throw new Error("missing subject");
    return payload.sub;
  } catch (error) {
    const expired = error instanceof errors.JWTExpired;
    throw new AppError(401, expired ? "Access token expired" : "Invalid access token", {
      code: expired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
    });
  }
};
