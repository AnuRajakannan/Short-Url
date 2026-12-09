import { z } from "zod";
import {
  isReservedShortCode,
  SHORT_CODE_PATTERN,
} from "../constants/reservedCodes.js";

const MAX_URL_LENGTH = 2048;

const isAllowedUrl = (value) => {
  try {
    const parsed = new URL(value);
    return (
      ["http:", "https:"].includes(parsed.protocol) &&
      // user:pass@host links leak credentials and are a common phishing trick
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
};

const urlField = z
  .string({ error: "URL is required" })
  .trim()
  .min(1, "URL is required")
  .max(MAX_URL_LENGTH, `URL must be at most ${MAX_URL_LENGTH} characters`)
  .refine(
    isAllowedUrl,
    "Enter a valid http:// or https:// URL without a username or password"
  );

const shortCodeField = z
  .string({ error: "Short code must be a string" })
  .trim()
  .refine(
    (value) => SHORT_CODE_PATTERN.test(value),
    "Short code must be 3-30 characters: letters, numbers, hyphens or underscores"
  )
  .refine((value) => !isReservedShortCode(value), "This short code is reserved");

// Each schema describes the request parts it validates: { body, query, params }.
export const createUrlSchema = {
  body: z.object({ url: urlField, shortCode: shortCodeField.optional() }).strict(),
};

export const updateUrlSchema = {
  body: z.object({ url: urlField }).strict(),
};

export const listUrlsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).default(""),
  }),
};
