import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const env = {
    databaseUrlConfigured: Boolean(process.env.DATABASE_URL),
    sessionSecretConfigured:
      Boolean(process.env.SESSION_SECRET) &&
      (process.env.SESSION_SECRET?.length ?? 0) >= 16,
    llmBaseUrlConfigured: Boolean(process.env.LLM_BASE_URL),
    llmApiKeyConfigured: Boolean(process.env.LLM_API_KEY),
    llmMockMode: process.env.LLM_MOCK_MODE?.toLowerCase() === "true",
  };

  let dbConnected = false;
  let dbError: string | undefined;

  if (env.databaseUrlConfigured) {
    try {
      const db = getDb();
      await db.execute(sql`SELECT 1`);
      dbConnected = true;
    } catch (error) {
      dbError =
        error instanceof Error ? error.message : "Database ping failed.";
    }
  } else {
    dbError = "DATABASE_URL is not configured.";
  }

  return NextResponse.json(
    {
      ok: dbConnected,
      db: dbConnected ? "connected" : "unavailable",
      ...(dbError ? { dbError } : {}),
      env,
      timestamp: new Date().toISOString(),
    },
    { status: dbConnected ? 200 : 503 },
  );
}