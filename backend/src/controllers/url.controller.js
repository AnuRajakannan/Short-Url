import config from "../config/env.js";
import * as urlService from "../services/url.service.js";
import AppError from "../utils/AppError.js";

const getBaseUrl = (req) => config.baseUrl || `${req.protocol}://${req.get("host")}`;

// Never expose the owner's id.
const withShortUrl = (req, { userId, ...url }) => ({
  ...url,
  shortUrl: `${getBaseUrl(req)}/${url.shortCode}`,
});

// Hosts a shortened link may NOT point to (this service itself).
const selfHosts = (req) => {
  const hosts = [req.get("host")];
  if (config.baseUrl) hosts.push(new URL(config.baseUrl).host);
  return hosts;
};

// Express 5 forwards rejected promises from async handlers to the error
// middleware, so controllers need no try/catch.

export const createShortUrl = async (req, res) => {
  const { url, shortCode } = req.valid.body;

  const created = await urlService.createUrl({
    url,
    shortCode,
    userId: req.user.id,
    forbiddenHosts: selfHosts(req),
  });

  res.status(201).location(`${getBaseUrl(req)}/${created.shortCode}`).json(withShortUrl(req, created));
};

export const getAllShortUrls = async (req, res) => {
  const result = await urlService.getAllUrls({ ...req.valid.query, userId: req.user.id });

  res.status(200).json({
    ...result,
    urls: result.urls.map((url) => withShortUrl(req, url)),
  });
};

export const getShortUrl = async (req, res) => {
  const result = await urlService.getUrlByCode(req.params.shortCode, req.user.id);

  res.status(200).json(withShortUrl(req, result));
};

export const updateShortUrl = async (req, res) => {
  const result = await urlService.updateUrl(
    req.params.shortCode,
    req.user.id,
    req.valid.body.url,
    selfHosts(req)
  );

  res.status(200).json(withShortUrl(req, result));
};

export const deleteShortUrl = async (req, res) => {
  await urlService.deleteUrl(req.params.shortCode, req.user.id);

  res.status(204).send();
};

export const getShortUrlStats = async (req, res) => {
  const result = await urlService.getUrlStats(req.params.shortCode, req.user.id);

  res.status(200).json(result);
};

export const redirectShortUrl = async (req, res) => {
  const target = await urlService.resolveRedirect(req.params.shortCode, {
    countVisit: req.method !== "HEAD",
  });

  // Defence in depth: never redirect to anything but http(s), even if a row
  // was written by something other than this API.
  if (!/^https?:\/\//i.test(target)) {
    throw AppError.notFound("Short URL not found");
  }

  // The target can be edited and visits are counted: nothing may cache this.
  res.setHeader("Cache-Control", "no-store");
  res.redirect(302, target);
};
