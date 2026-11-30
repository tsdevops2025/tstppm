import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getSession } from "@/lib/auth/session";
import { verifyTotpToken } from "@/lib/auth/totp";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  token: z.string().regex(/^\d{6}$/),
  /** When true, marks MFA as enrolled after a valid first code. */
  enable: z.boolean().optional(),
});

/**
 * Stub: verify TOTP during login challenge or enrollment confirmation.
 */
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid MFA payload" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user?.totpSecret) {
      return NextResponse.json({ error: "MFA not configured" }, { status: 400 });
    }

    const valid = await verifyTotpToken(user.totpSecret, parsed.data.token);
    if (!valid) {
      return NextResponse.json({ error: "Invalid authenticator code" }, { status: 401 });
    }

    if (parsed.data.enable || !user.totpEnabled) {
      await prisma.user.update({
        where: { id: user.id },
        data: { totpEnabled: true },
      });
    }

    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role,
      mfaPending: false,
    });

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("mfa verify failed", error);
    return NextResponse.json({ error: "MFA verification failed" }, { status: 500 });
  }
}
