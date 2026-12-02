import { SkillsManager } from "@/components/skills-manager";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "Skills" };

export const instant = false;

export default async function SkillsPage() {
  const prisma = await getDb();
  const skills = await prisma.skill.findMany({ orderBy: { name: "asc" } });

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <PageHeader
        title="Skills catalog"
        description="Reusable skills assigned to stakeholders and required by project teams."
      />
      <SkillsManager initialSkills={skills} />
    </section>
  );
}
