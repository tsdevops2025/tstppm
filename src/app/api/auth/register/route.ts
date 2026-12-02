import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(10).max(128),
  name: z.string().min(1).max(120).optional(),
});

/**
 * Stub: email/password registration.
 * Production: add rate limiting, email verification, invite-only signup.
 */
export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid registration payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash,
      },
    });

    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role,
      mfaPending: false,
    });

    return NextResponse.json({
      id: user.id,
      email: user.email,
      mfaRequired: false,
      message: "Registered. Enroll MFA via /api/auth/mfa/setup before production use.",
    });
  } catch (error) {
    console.error("register failed", error);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
