// Runs tests/integration against a THROWAWAY database.
//   TEST_DATABASE_URL=postgresql://.../url_shortener_test npm run test:integration
// The tests TRUNCATE every table, so this refuses any database whose name does
// not end in "_test".
import "dotenv/config";
import { spawnSync } from "node:child_process";

const url = process.env.TEST_DATABASE_URL;

if (!url) {
  console.error("TEST_DATABASE_URL is not set. Point it at an empty database named *_test.");
  process.exit(1);
}

const dbName = decodeURIComponent(new URL(url.replace(/@([^@/]*)@/, "@")).pathname.slice(1));
if (!/_test$/.test(dbName)) {
  console.error(`Refusing to run: database "${dbName}" does not end in "_test" (tests wipe all tables).`);
  process.exit(1);
}

const env = {
  ...process.env,
  NODE_ENV: "test",
  DATABASE_URL: url, // overrides .env: dotenv never replaces existing variables
  BASE_URL: "http://short.test", // fixed so tests do not depend on your .env
  FRONTEND_URL: "http://localhost:5173",
  COOKIE_SAMESITE: "lax",
  JWT_ACCESS_SECRET: "integration-test-secret-integration-test-secret",
  RATE_LIMIT_REFRESH: "100000",
  RATE_LIMIT_READ: "100000",
  RATE_LIMIT_WRITE: "100000",
  RATE_LIMIT_REDIRECT: "100000",
  RATE_LIMIT_AUTH: "100000",
  RATE_LIMIT_REGISTER: "100000",
  LOG_LEVEL: "error",
};

const run = (cmd, args) => spawnSync(cmd, args, { stdio: "inherit", env });

console.log(`Applying migrations to ${dbName}…`);
if (run("npx", ["prisma7", "migrate", "deploy"]).status !== 0) process.exit(1);

// One file at a time: files share the database.
const result = run("node", ["--test", "--test-concurrency=1", "tests/integration/"]);
process.exit(result.status ?? 1);
