import { PrismaClient } from "../../generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";
import config from "./env.js";

const adapter = new PrismaPg({
  connectionString: config.databaseUrl,
  max: 10, // pool size
  connectionTimeoutMillis: 5_000, // fail fast (-> 503) instead of hanging when the pool is exhausted
  idleTimeoutMillis: 30_000,
});

const prisma = new PrismaClient({ adapter });

export default prisma;
