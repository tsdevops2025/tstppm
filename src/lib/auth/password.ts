import bcrypt from "bcryptjs";
import { getPasswordPepper } from "@/lib/env";

const BCRYPT_ROUNDS = 12;

function withPepper(password: string): string {
  return `${password}${getPasswordPepper()}`;
}

/** Hash a plaintext password for storage. Never log the result. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(withPepper(password), BCRYPT_ROUNDS);
}

/** Constant-time compare of plaintext password against stored hash. */
export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(withPepper(password), passwordHash);
}
