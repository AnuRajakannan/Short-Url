import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

if (!baseURL) {
  // Fail loudly in development instead of sending requests to the wrong place.
  console.error("VITE_API_BASE_URL is not set. Check frontend/.env");
}

export const api = axios.create({
  baseURL,
  timeout: 10000,
  withCredentials: true, // send the httpOnly session cookie to the API
  headers: { "Content-Type": "application/json" },
});

/**
 * Normalised error thrown by every service call.
 *   status      HTTP status (0 when the server could not be reached)
 *   message     human-readable text safe to show in the UI
 *   fieldErrors { [field]: message } from a 400 "Validation failed" response
 */
export class ApiError extends Error {
  constructor({ status, message, fieldErrors = {} }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const toApiError = (error) => {
  if (!error.response) {
    return new ApiError({
      status: 0,
      message: "Cannot reach the server. Check your connection and try again.",
    });
  }

  const { status, data } = error.response;

  // 429 comes from express-rate-limit as plain text, not JSON.
  if (status === 429) {
    return new ApiError({
      status,
      message: "Too many requests. Please wait a few minutes and try again.",
    });
  }

  // Backend validation errors look like: { errors: [{ field: "body.url", message }] }
  const fieldErrors = {};
  if (Array.isArray(data?.errors)) {
    for (const issue of data.errors) {
      const field = String(issue.field).replace(/^body\./, "");
      fieldErrors[field] ??= issue.message;
    }
  }

  return new ApiError({
    status,
    message:
      typeof data?.message === "string" ? data.message : "Something went wrong.",
    fieldErrors,
  });
};

// --- Authentication: Bearer access token + rotating refresh token ----------
//
// access token  : short-lived JWT, kept ONLY in memory (a module variable), so
//                 it never touches localStorage and dies with the tab.
// refresh token : httpOnly cookie managed by the browser/server; JavaScript
//                 cannot read it. POST /auth/refresh swaps it for a new pair.

let accessToken = null;
export const setAccessToken = (token) => {
  accessToken = token;
};

// Set by the app: called when the login is over (refresh failed / logged out).
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Single flight: if five requests hit 401 together, only ONE refresh is sent
// (refresh tokens rotate, so parallel refreshes would waste or revoke tokens).
let refreshInFlight = null;

export const refreshSession = () => {
  refreshInFlight ??= api
    .post("/auth/refresh")
    .then(({ data }) => {
      setAccessToken(data.accessToken);
      return data;
    })
    .catch((error) => {
      setAccessToken(null);
      throw error;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
};

// Login/register/refresh answer 401 for their own reasons: never refresh-retry those.
const isAuthPath = (url = "") => url.startsWith("/auth/");

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const apiError = toApiError(error);
    const original = error.config;

    // Expired access token -> refresh once, then replay the original request.
    if (apiError.status === 401 && original && !original._retried && !isAuthPath(original.url)) {
      original._retried = true;
      try {
        await refreshSession();
        return api(original); // request interceptor attaches the new token
      } catch {
        onUnauthorized();
      }
    }

    return Promise.reject(apiError);
  }
);
