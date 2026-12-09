import prisma from "../config/prisma.js";
import AppError from "../utils/AppError.js";
import generateShortCode from "../utils/generateShortCode.js";

const MAX_CODE_ATTEMPTS = 5;

const notFound = () => AppError.notFound("Short URL not found");

// Prisma error codes: P2002 = unique violation, P2025 = row not found.
const isUniqueViolation = (error) => error?.code === "P2002";
const isMissingRow = (error) => error?.code === "P2025";

// Refuse links that point back at this service (they would redirect forever).
const assertNotSelfReferential = (url, forbiddenHosts = []) => {
  const { host } = new URL(url);

  if (forbiddenHosts.some((h) => h && h.toLowerCase() === host.toLowerCase())) {
    throw new AppError(400, "Validation failed", {
      code: "VALIDATION_ERROR",
      errors: [{ field: "body.url", message: "You cannot shorten a link to this service" }],
    });
  }
};

export const createUrl = async ({ url, shortCode, userId, forbiddenHosts }) => {
  assertNotSelfReferential(url, forbiddenHosts);

  if (shortCode) {
    try {
      return await prisma.url.create({ data: { url, shortCode, userId } });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw AppError.conflict("Short code already exists");
      }
      throw error;
    }
  }

  // Generated codes are random: on the (very unlikely) collision, try again.
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    try {
      return await prisma.url.create({
        data: { url, shortCode: generateShortCode(), userId },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  throw AppError.unavailable("Unable to generate a unique short code. Please retry.");
};

export const getAllUrls = async ({ userId, page, limit, search }) => {
  const skip = (page - 1) * limit;

  const where = {
    userId,
    ...(search && {
      OR: [
        { url: { contains: search, mode: "insensitive" } },
        { shortCode: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  const [urls, total] = await prisma.$transaction([
    prisma.url.findMany({
      where,
      skip,
      take: limit,
      // id as tie-breaker keeps pagination stable when createdAt values match
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.url.count({ where }),
  ]);

  return {
    urls,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

// Ownership is part of the lookup: someone else's URL is indistinguishable
// from a missing one (404), so codes cannot be probed.
export const getUrlByCode = async (shortCode, userId) => {
  const url = await prisma.url.findFirst({ where: { shortCode, userId } });

  if (!url) throw notFound();

  return url;
};

// update/delete use one query each. A concurrently deleted row surfaces as
// P2025, which we report as a normal 404 (no find-then-write race).
export const updateUrl = async (shortCode, userId, url, forbiddenHosts) => {
  assertNotSelfReferential(url, forbiddenHosts);

  try {
    return await prisma.url.update({ where: { shortCode, userId }, data: { url } });
  } catch (error) {
    throw isMissingRow(error) ? notFound() : error;
  }
};

export const deleteUrl = async (shortCode, userId) => {
  try {
    return await prisma.url.delete({ where: { shortCode, userId } });
  } catch (error) {
    throw isMissingRow(error) ? notFound() : error;
  }
};

export const getUrlStats = async (shortCode, userId) => {
  const url = await getUrlByCode(shortCode, userId);

  return {
    id: url.id,
    url: url.url,
    shortCode: url.shortCode,
    accessCount: url.accessCount,
    lastAccessedAt: url.lastAccessedAt,
    createdAt: url.createdAt,
    updatedAt: url.updatedAt,
  };
};

// Public redirect. `countVisit` is false for HEAD requests (link checkers,
// previews) so they do not inflate the click count.
export const resolveRedirect = async (shortCode, { countVisit = true } = {}) => {
  if (!countVisit) {
    const row = await prisma.url.findUnique({
      where: { shortCode },
      select: { url: true },
    });
    if (!row) throw notFound();
    return row.url;
  }

  // One atomic statement: increment AND read the target. No find-then-update
  // gap, so a concurrent delete cannot turn into a 500.
  // Raw SQL (instead of prisma.url.update) on purpose: it leaves "updatedAt"
  // alone, so updatedAt keeps meaning "the URL was last edited", while
  // lastAccessedAt records the last click. (Columns are timestamp WITHOUT time
  // zone and Prisma stores UTC, hence AT TIME ZONE 'UTC'.)
  const rows = await prisma.$queryRaw`
    UPDATE "Url"
    SET "accessCount" = "accessCount" + 1,
        "lastAccessedAt" = (NOW() AT TIME ZONE 'UTC')
    WHERE "shortCode" = ${shortCode}
    RETURNING "url"`;

  if (rows.length === 0) throw notFound();

  return rows[0].url;
};
