import { z } from "zod";
import {
  MAX_URL_LENGTH,
  RESERVED_SHORT_CODES,
  SHORT_CODE_RULES,
} from "@/constants";

// Mirrors backend/src/validators/url.validator.js with friendlier messages.
const urlField = z
  .string()
  .trim()
  .min(1, "URL is required")
  .max(MAX_URL_LENGTH, `URL must be at most ${MAX_URL_LENGTH} characters`)
  .refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Enter a valid URL starting with http:// or https://");

// Optional field: an empty input is allowed and means "generate for me".
const shortCodeField = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || value.length >= SHORT_CODE_RULES.min,
    `Short code must be at least ${SHORT_CODE_RULES.min} characters`
  )
  .refine(
    (value) => value.length <= SHORT_CODE_RULES.max,
    `Short code must be at most ${SHORT_CODE_RULES.max} characters`
  )
  .refine(
    (value) => value === "" || SHORT_CODE_RULES.pattern.test(value),
    "Use only letters, numbers, hyphens and underscores"
  )
  .refine(
    (value) => !RESERVED_SHORT_CODES.includes(value.toLowerCase()),
    "This short code is reserved"
  );

export const createUrlSchema = z.object({
  url: urlField,
  shortCode: shortCodeField,
});

export const updateUrlSchema = z.object({
  url: urlField,
});
