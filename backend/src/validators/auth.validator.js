import { z } from "zod";

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const registerSchema = {
  body: z
    .object({
      email,
      // 8 minimum per NIST; 128 maximum stops absurd inputs hashing for ages.
      password: z
        .string({ error: "Password is required" })
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must be at most 128 characters"),
    })
    .strict(),
};

export const loginSchema = {
  body: z
    .object({
      email,
      password: z.string({ error: "Password is required" }).min(1, "Password is required").max(128),
    })
    .strict(),
};
