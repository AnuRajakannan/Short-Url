import express from "express";

import { redirectShortUrl } from "../controllers/url.controller.js";
import { shortCodeParam } from "./param.js";

const router = express.Router();

router.param("shortCode", shortCodeParam);

router.get("/:shortCode", redirectShortUrl);

export default router;
