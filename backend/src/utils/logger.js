// Minimal structured logger: one JSON object per line in production (easy to
// ship to any log platform), readable text in development.
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

const threshold = () =>
  LEVELS[process.env.LOG_LEVEL] ??
  (process.env.NODE_ENV === "production" ? LEVELS.info : LEVELS.debug);

export const serializeError = (error) =>
  error instanceof Error
    ? { name: error.name, message: error.message, code: error.code, stack: error.stack }
    : { message: String(error) };

const write = (level, message, meta = {}) => {
  if (LEVELS[level] < threshold()) return;
  if (process.env.NODE_ENV === "test") return;

  const { err, ...rest } = meta;
  const entry = {
    level,
    time: new Date().toISOString(),
    msg: message,
    ...rest,
    ...(err ? { err: serializeError(err) } : {}),
  };

  const stream = level === "error" || level === "warn" ? console.error : console.log;

  if (process.env.NODE_ENV === "production") {
    stream(JSON.stringify(entry));
  } else {
    const { level: l, time, msg, err: e, ...ctx } = entry;
    const extra = Object.keys(ctx).length ? " " + JSON.stringify(ctx) : "";
    stream(`${time} ${l.toUpperCase().padEnd(5)} ${msg}${extra}`);
    if (e?.stack) stream(e.stack);
  }
};

const logger = {
  debug: (msg, meta) => write("debug", msg, meta),
  info: (msg, meta) => write("info", msg, meta),
  warn: (msg, meta) => write("warn", msg, meta),
  error: (msg, meta) => write("error", msg, meta),
};

export default logger;
