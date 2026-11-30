import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(128),
});

/**
 * Stub: email/password login.
 * If MFA is enabled, returns mfaRequired and sets a short-lived mfaPending session.
 */
export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials payload" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.totpEnabled) {
      await createSession({
        userId: user.id,
        email: user.email,
        role: user.role,
        mfaPending: true,
      });
      return NextResponse.json({
        mfaRequired: true,
        message: "Enter the TOTP code from Google Authenticator.",
      });
    }

    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role,
      mfaPending: false,
    });

    return NextResponse.json({
      mfaRequired: false,
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("login failed", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
