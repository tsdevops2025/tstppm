import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/** Opt into request-time rendering before touching Postgres (Cache Components). */
export async function getDb() {
  await connection();
  return prisma;
}
