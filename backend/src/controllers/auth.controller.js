import config from "../config/env.js";
import * as authService from "../services/auth.service.js";
import { getRefreshToken, refreshCookieOptions } from "../middleware/auth.middleware.js";

// Access token -> JSON body (client keeps it in memory, sends it as a Bearer header).
// Refresh token -> httpOnly cookie scoped to /auth (never exposed to JavaScript).
const sendSession = (res, status, session) => {
  res.cookie(config.auth.refreshCookieName, session.refreshToken, {
    ...refreshCookieOptions(),
    expires: session.refreshExpiresAt,
  });

  res.status(status).json({
    user: session.user,
    accessToken: session.accessToken,
    tokenType: "Bearer",
    expiresIn: session.expiresIn,
  });
};

export const register = async (req, res) =>
  sendSession(res, 201, await authService.register(req.valid.body));

export const login = async (req, res) =>
  sendSession(res, 200, await authService.login(req.valid.body));

export const refresh = async (req, res) => {
  try {
    sendSession(res, 200, await authService.refresh(getRefreshToken(req)));
  } catch (error) {
    // A rejected refresh token is useless: tell the browser to drop it.
    if (error.code === "INVALID_REFRESH_TOKEN") {
      res.clearCookie(config.auth.refreshCookieName, refreshCookieOptions());
    }
    throw error;
  }
};

export const logout = async (req, res) => {
  await authService.logout(getRefreshToken(req));
  res.clearCookie(config.auth.refreshCookieName, refreshCookieOptions());
  res.status(204).send();
};

export const me = async (req, res) => {
  res.status(200).json({ user: await authService.getUserById(req.user.id) });
};
