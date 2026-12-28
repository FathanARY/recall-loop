import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type RecallLoopDb = NodePgDatabase<typeof schema>;

declare global {
  var __recallLoopPool: Pool | undefined;
  var __recallLoopDb: RecallLoopDb | undefined;
}

export function getDb(): RecallLoopDb {
  if (globalThis.__recallLoopDb) {
    return globalThis.__recallLoopDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const pool =
    globalThis.__recallLoopPool ??
    new Pool({
      connectionString,
      max: process.env.NODE_ENV === "production" ? 5 : 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

  const db = drizzle(pool, { schema });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__recallLoopPool = pool;
    globalThis.__recallLoopDb = db;
  } else {
    globalThis.__recallLoopPool = pool;
    globalThis.__recallLoopDb = db;
  }

  return db;
}

export type DbClient = RecallLoopDb;
export type DbTransaction = Parameters<
  Parameters<RecallLoopDb["transaction"]>[0]
>[0];