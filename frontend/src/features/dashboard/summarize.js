// Everything here is derived from the URL list the API already returns
// (accessCount, lastAccessedAt, createdAt). No click history is invented.

const DAY = 24 * 60 * 60 * 1000;
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};

export function summarize(urls = [], days = 30) {
  const totalClicks = urls.reduce((n, u) => n + u.accessCount, 0);
  const clicked = urls.filter((u) => u.accessCount > 0).length;

  const top = [...urls]
    .sort((a, b) => b.accessCount - a.accessCount)
    .slice(0, 5)
    .filter((u) => u.accessCount > 0)
    .map((u) => ({ name: `/${u.shortCode}`, shortCode: u.shortCode, clicks: u.accessCount }));

  // Links created per day for the last `days` days, with cumulative total.
  const counts = new Map();
  for (const u of urls) counts.set(dayKey(u.createdAt), (counts.get(dayKey(u.createdAt)) ?? 0) + 1);
  const today = new Date();
  const before = urls.filter((u) => new Date(u.createdAt) < new Date(today.getTime() - (days - 1) * DAY)).length;
  let running = before;
  const created = Array.from({ length: days }, (_, i) => {
    const d = new Date(today.getTime() - (days - 1 - i) * DAY);
    const n = counts.get(dayKey(d)) ?? 0;
    running += n;
    return {
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      created: n,
      total: running,
    };
  });

  const weekAgo = Date.now() - 7 * DAY;
  return {
    totalLinks: urls.length,
    totalClicks,
    avgClicks: urls.length ? totalClicks / urls.length : 0,
    clicked,
    unclicked: urls.length - clicked,
    activeThisWeek: urls.filter((u) => u.lastAccessedAt && new Date(u.lastAccessedAt).getTime() >= weekAgo).length,
    top,
    created,
    createdInRange: created.reduce((n, d) => n + d.created, 0),
  };
}
