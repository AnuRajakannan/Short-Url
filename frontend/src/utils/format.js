const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatDate = (iso) => (iso ? dateFormatter.format(new Date(iso)) : "—");

export const formatDateTime = (iso) =>
  iso ? dateTimeFormatter.format(new Date(iso)) : "—";

export const formatNumber = (n) => new Intl.NumberFormat().format(n ?? 0);

// Show "example.com/path…" style text without the protocol.
export const displayUrl = (url) => url.replace(/^https?:\/\//, "");

const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
export const formatTime = (iso) => (iso ? timeFormatter.format(new Date(iso)) : "—");

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const UNITS = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];
// "3 days ago", "yesterday", "just now"
export const formatRelative = (iso) => {
  if (!iso) return "";
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
};

// { host: "example.com", path: "/a/b?x=1" } for compact two-tone display.
export const splitUrl = (url) => {
  try {
    const u = new URL(url);
    const rest = `${u.pathname === "/" ? "" : u.pathname}${u.search}`;
    return { host: u.host.replace(/^www\./, ""), path: rest };
  } catch {
    return { host: displayUrl(url), path: "" };
  }
};
