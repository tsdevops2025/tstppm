import { NextResponse } from "next/server";
import { emptyToNull, skillBodySchema } from "@/lib/pmbok";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const skills = await prisma.skill.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(skills);
  } catch (error) {
    console.error("list skills failed", error);
    return NextResponse.json({ error: "Failed to list skills" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const parsed = skillBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid skill payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const skill = await prisma.skill.create({
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
      },
    });
    return NextResponse.json(skill, { status: 201 });
  } catch (error) {
    console.error("create skill failed", error);
    return NextResponse.json({ error: "Failed to create skill" }, { status: 500 });
  }
}
