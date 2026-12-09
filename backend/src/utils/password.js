import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

// scrypt (memory-hard KDF, built into Node: no native dependency).
// Stored as "scrypt:<salt hex>:<hash hex>".
const KEY_LENGTH = 64;

export const hashPassword = async (password) => {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
};

export const verifyPassword = async (password, stored) => {
  const [scheme, saltHex, hashHex] = String(stored).split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);

  return crypto.timingSafeEqual(actual, expected);
};

// Used to burn the same CPU time when an email does not exist, so response
// time does not reveal which emails are registered.
export const DUMMY_HASH = await hashPassword("not-a-real-password");
