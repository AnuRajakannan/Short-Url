// Short codes that would collide with top-level routes of this service.
// Express matches routes case-insensitively, so always compare in lowercase.
export const RESERVED_SHORT_CODES = ["shorten", "auth", "health", "ready"];

export const isReservedShortCode = (code) =>
  RESERVED_SHORT_CODES.includes(String(code).toLowerCase());

export const SHORT_CODE_PATTERN = /^[a-zA-Z0-9_-]{3,30}$/;
