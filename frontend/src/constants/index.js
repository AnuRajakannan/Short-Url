// Reserved words: the backend uses these as API routes, so a custom short code
// with one of these names could be created but would never redirect.
export const RESERVED_SHORT_CODES = ["shorten", "auth", "health", "ready"];

export const SHORT_CODE_RULES = {
  min: 3,
  max: 30,
  pattern: /^[a-zA-Z0-9_-]+$/,
};

export const MAX_URL_LENGTH = 2048;

export const DEFAULT_PAGE_SIZE = 10;
