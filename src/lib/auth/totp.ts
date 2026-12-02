import { generateSecret, generateURI, verify } from "otplib";
import { appConfig } from "@/lib/env";

/**
 * TOTP helpers for Google Authenticator–compatible MFA.
 * Secrets must be stored encrypted at rest in production (placeholder: plaintext env-ready).
 */

/** Generate a new base32 secret for MFA enrollment. */
export function generateTotpSecret(): string {
  return generateSecret();
}

/** otpauth:// URI for QR code enrollment in Google Authenticator. */
export function buildTotpUri(email: string, secret: string): string {
  return generateURI({
    issuer: appConfig.name,
    label: email,
    secret,
  });
}

/** Verify a 6-digit TOTP code against the user's secret. */
export async function verifyTotpToken(
  secret: string,
  token: string,
): Promise<boolean> {
  const result = await verify({ secret, token });
  return result.valid;
}
