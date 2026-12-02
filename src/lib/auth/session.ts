import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getAuthSecret } from "@/lib/env";

const SESSION_COOKIE = "tstppm_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = {
  userId: string;
  email: string;
  role: string;
  /** true after password ok but before MFA; false when fully authenticated */
  mfaPending: boolean;
  exp: number;
};

function sign(payloadB64: string): string {
  return createHmac("sha256", getAuthSecret()).update(payloadB64).digest("base64url");
}

function encodeSession(payload: SessionPayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = sign(payloadB64);
  return `${payloadB64}.${sig}`;
}

function decodeSession(token: string): SessionPayload | null {
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;

  const expected = sign(payloadB64);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(
  data: Omit<SessionPayload, "exp">,
): Promise<void> {
  const jar = await cookies();
  const token = encodeSession({
    ...data,
    exp: Date.now() + MAX_AGE_SECONDS * 1000,
  });
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeSession(token);
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/**
 * Stub: wire middleware/route guards to require a fully authenticated session.
 * MFA-pending sessions must complete TOTP before accessing app routes.
 */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || session.mfaPending) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
