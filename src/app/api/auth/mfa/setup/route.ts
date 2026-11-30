import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { buildTotpUri, generateTotpSecret } from "@/lib/auth/totp";
import { prisma } from "@/lib/prisma";

/**
 * Stub: begin TOTP MFA enrollment.
 * Returns otpauth URI for Google Authenticator QR; secret stored on user (encrypt at rest in prod).
 */
export async function POST() {
  try {
    const session = await getSession();
    if (!session || session.mfaPending) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const secret = generateTotpSecret();
    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { totpSecret: secret, totpEnabled: false },
    });

    const otpauthUrl = buildTotpUri(user.email, secret);

    return NextResponse.json({
      otpauthUrl,
      /** Shown once for manual entry; do not log. */
      secret,
      message: "Scan with Google Authenticator, then POST /api/auth/mfa/verify to enable.",
    });
  } catch (error) {
    console.error("mfa setup failed", error);
    return NextResponse.json({ error: "MFA setup failed" }, { status: 500 });
  }
}
