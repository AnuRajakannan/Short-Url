import AppError from "../utils/AppError.js";
import { SHORT_CODE_PATTERN } from "../constants/reservedCodes.js";

// router.param handler: a code that cannot be a valid short code cannot exist,
// so answer 404 without touching the database.
export const shortCodeParam = (req, res, next, value) => {
  if (!SHORT_CODE_PATTERN.test(value)) {
    return next(AppError.notFound("Short URL not found"));
  }
  next();
};
