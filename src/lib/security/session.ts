import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb } from "@/db";
import { guestSessions } from "@/db/schema";
import { uuidSchema } from "@/lib/validation/inputs";

export const SESSION_COOKIE_NAME = "rl_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET environment variable must be configured with at least 16 characters.",
    );
  }
  return secret;
}

export function signSessionId(sessionId: string, secret?: string): string {
  const hmacKey = secret ?? getSessionSecret();
  const signature = crypto
    .createHmac("sha256", hmacKey)
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${signature}`;
}

export function verifySignedSessionToken(
  token: string | undefined,
  secret?: string,
): string | null {
  if (!token) return null;

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) return null;

  const sessionId = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);

  if (!uuidSchema.safeParse(sessionId).success) {
    return null;
  }

  const expectedSig = signSessionId(sessionId, secret).slice(dotIndex + 1);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  return sessionId;
}

export function attachSessionCookie(
  response: NextResponse,
  sessionId: string,
  request?: Request,
): void {
  const isHttpsRequest = request
    ? request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://")
    : process.env.NODE_ENV === "production";

  response.cookies.set(SESSION_COOKIE_NAME, signSessionId(sessionId), {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function getCurrentSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const sessionId = verifySignedSessionToken(rawToken);
  if (!sessionId) return null;

  const db = getDb();
  const [existing] = await db
    .select({ id: guestSessions.id })
    .from(guestSessions)
    .where(eq(guestSessions.id, sessionId))
    .limit(1);

  if (!existing) return null;

  await db
    .update(guestSessions)
    .set({ lastSeenAt: new Date() })
    .where(eq(guestSessions.id, sessionId));

  return existing.id;
}

export async function getOrCreateSession(): Promise<{
  sessionId: string;
  isNew: boolean;
}> {
  const existing = await getCurrentSessionId();
  if (existing) {
    return { sessionId: existing, isNew: false };
  }

  const db = getDb();
  const [created] = await db
    .insert(guestSessions)
    .values({})
    .returning({ id: guestSessions.id });

  if (!created) {
    throw new Error("Failed to create anonymous guest session.");
  }

  return { sessionId: created.id, isNew: true };
}