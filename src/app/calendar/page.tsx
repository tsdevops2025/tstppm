import { ScheduleWorkspace } from "@/components/schedule/schedule-workspace";
import { getDb } from "@/lib/db";
import { loadScheduleBundle } from "@/lib/schedule/load";

export const instant = false;

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const prisma = await getDb();
  const bundle = await loadScheduleBundle(prisma);

  return (
    <section className="mx-auto max-w-[1400px] space-y-4 px-4 py-8">
      <ScheduleWorkspace
        initial={bundle}
        defaultLens="calendar"
        title="Calendar"
        description="Month / week / day lens over the shared schedule — tasks, milestones, meetings, risk & issue dues, procurement — with Sri Lanka weekend/holiday shading."
      />
    </section>
  );
}
