import crypto from "node:crypto";
import { isReservedShortCode } from "../constants/reservedCodes.js";

// URL-safe, no look-alike separators: [A-Za-z0-9] only (62 symbols).
// 62^8 ≈ 2.2e14 combinations. crypto.randomInt is unbiased (no modulo bias).
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const GENERATED_CODE_LENGTH = 8;

const generateShortCode = () => {
  let code;

  do {
    code = Array.from(
      { length: GENERATED_CODE_LENGTH },
      () => ALPHABET[crypto.randomInt(ALPHABET.length)]
    ).join("");
  } while (isReservedShortCode(code));

  return code;
};

export default generateShortCode;
