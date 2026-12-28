import { describe, expect, it } from "vitest";
import { signSessionId, verifySignedSessionToken } from "../session";

const TEST_SECRET = "unit-test-secret-0123456789abcdef";
const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("signed guest session tokens", () => {
  it("signs and verifies a valid UUID token", () => {
    const token = signSessionId(VALID_UUID, TEST_SECRET);
    expect(verifySignedSessionToken(token, TEST_SECRET)).toBe(VALID_UUID);
  });

  it("rejects tampered signatures, wrong secrets, and malformed IDs", () => {
    const token = signSessionId(VALID_UUID, TEST_SECRET);
    expect(verifySignedSessionToken(token, "different-secret-0123456789abcdef")).toBeNull();
    expect(verifySignedSessionToken(`${token}a`, TEST_SECRET)).toBeNull();
    expect(verifySignedSessionToken("not-a-uuid.abcdef", TEST_SECRET)).toBeNull();
    expect(verifySignedSessionToken(undefined, TEST_SECRET)).toBeNull();
  });
});