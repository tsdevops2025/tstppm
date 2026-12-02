/**
 * Server-side env helpers. Never import secrets into client components.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getDatabaseUrl(): string {
  return required("DATABASE_URL", process.env.DATABASE_URL);
}

/** Used to sign session cookies / JWTs. Rotate in production. */
export function getAuthSecret(): string {
  return required("AUTH_SECRET", process.env.AUTH_SECRET);
}

/** Optional pepper for password hashing (appended before bcrypt). */
export function getPasswordPepper(): string {
  return process.env.PASSWORD_PEPPER ?? "";
}

export const appConfig = {
  name: process.env.APP_NAME ?? "TSTPPM",
  url: process.env.APP_URL ?? "http://localhost:3000",
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
} as const;
