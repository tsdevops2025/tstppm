import { ScheduleWorkspace } from "@/components/schedule/schedule-workspace";
import { getDb } from "@/lib/db";
import { loadScheduleBundle } from "@/lib/schedule/load";

export const instant = false;

export const metadata = { title: "Gantt" };

export default async function GanttPage() {
  const prisma = await getDb();
  const bundle = await loadScheduleBundle(prisma);

  return (
    <section className="mx-auto max-w-[1400px] space-y-4 px-4 py-8">
      <ScheduleWorkspace
        initial={bundle}
        defaultLens="gantt"
        title="Gantt"
        description="Multi-project WBS roll-up, dependencies (FS/SS/FF/SF), critical path, baselines, and drag schedule edits — same records as Calendar."
      />
    </section>
  );
}
