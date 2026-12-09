import AppError from "../utils/AppError.js";

const PARTS = ["params", "query", "body"];

// validate({ body?, query?, params? }) with Zod schemas.
// Parsed (trimmed / coerced / defaulted) values are placed on `req.valid`,
// because Express 5 makes req.query read-only.
const validate = (schemas) => (req, res, next) => {
  const valid = {};
  const errors = [];

  for (const part of PARTS) {
    if (!schemas[part]) continue;

    // No JSON body (or wrong Content-Type) leaves req.body undefined in Express 5.
    const input = part === "body" ? (req.body ?? {}) : req[part];
    const result = schemas[part].safeParse(input);

    if (result.success) {
      valid[part] = result.data;
    } else {
      for (const issue of result.error.issues) {
        // Unrecognized keys from .strict() have an empty path: report the key itself.
        const keys =
          issue.code === "unrecognized_keys" ? issue.keys : [issue.path.join(".")];
        for (const key of keys) {
          errors.push({
            field: [part, key].filter(Boolean).join("."),
            message:
              issue.code === "unrecognized_keys"
                ? "Unexpected field"
                : issue.message,
          });
        }
      }
    }
  }

  if (errors.length > 0) {
    return next(
      new AppError(400, "Validation failed", { code: "VALIDATION_ERROR", errors })
    );
  }

  req.valid = valid;
  next();
};

export default validate;
