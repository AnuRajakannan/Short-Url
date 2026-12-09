// One place for cache keys so invalidation never drifts from the queries.
export const urlKeys = {
  all: ["urls"],
  list: (params) => ["urls", "list", params],
  detail: (shortCode) => ["urls", "detail", shortCode],
  stats: (shortCode) => ["urls", "stats", shortCode],
};
