import express from "express";

import {
  createShortUrl,
  getAllShortUrls,
  getShortUrl,
  updateShortUrl,
  deleteShortUrl,
  getShortUrlStats,
} from "../controllers/url.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
  createUrlSchema,
  updateUrlSchema,
  listUrlsSchema,
} from "../validators/url.validator.js";
import { shortCodeParam } from "./param.js";

const router = express.Router();

router.use(requireAuth); // every URL-management route needs a logged-in user

router.param("shortCode", shortCodeParam);

router.post("/", validate(createUrlSchema), createShortUrl);
router.get("/", validate(listUrlsSchema), getAllShortUrls);

router.get("/:shortCode/stats", getShortUrlStats);
router.get("/:shortCode", getShortUrl);
router.put("/:shortCode", validate(updateUrlSchema), updateShortUrl);
router.delete("/:shortCode", deleteShortUrl);

export default router;
