/**
 * Sri Lanka / Asia working calendar helpers.
 * Weekend: Saturday (6) + Sunday (0) — common corporate calendar in LK.
 * Holidays: fixed + approximate movable observances for 2025–2027.
 */

export type Holiday = { date: string; name: string };

/** ISO weekday: 0=Sun … 6=Sat — treated as non-working. */
export const SRI_LANKA_WEEKEND_DAYS = [0, 6] as const;

const FIXED: { month: number; day: number; name: string }[] = [
  { month: 1, day: 1, name: "New Year's Day" },
  { month: 2, day: 4, name: "Independence Day" },
  { month: 5, day: 1, name: "May Day" },
  { month: 12, day: 25, name: "Christmas Day" },
];

/** Approximate national / bank holidays with known dates for near-term years. */
const MOVABLE: Record<number, Holiday[]> = {
  2025: [
    { date: "2025-01-13", name: "Duruthu Full Moon Poya" },
    { date: "2025-02-12", name: "Navam Full Moon Poya" },
    { date: "2025-03-13", name: "Medin Full Moon Poya" },
    { date: "2025-03-31", name: "Id-ul-Fitr (approx.)" },
    { date: "2025-04-12", name: "Sinhala & Tamil New Year Eve" },
    { date: "2025-04-13", name: "Sinhala & Tamil New Year" },
    { date: "2025-04-14", name: "Bak Full Moon Poya" },
    { date: "2025-05-12", name: "Vesak Full Moon Poya" },
    { date: "2025-05-13", name: "Day after Vesak" },
    { date: "2025-06-07", name: "Id-ul-Allah (approx.)" },
    { date: "2025-06-10", name: "Poson Full Moon Poya" },
    { date: "2025-07-10", name: "Esala Full Moon Poya" },
    { date: "2025-08-08", name: "Nikini Full Moon Poya" },
    { date: "2025-09-05", name: "Milad-un-Nabi (approx.)" },
    { date: "2025-09-07", name: "Binara Full Moon Poya" },
    { date: "2025-10-06", name: "Vap Full Moon Poya" },
    { date: "2025-10-20", name: "Deepavali" },
    { date: "2025-11-05", name: "Il Full Moon Poya" },
    { date: "2025-12-04", name: "Unduvap Full Moon Poya" },
  ],
  2026: [
    { date: "2026-01-03", name: "Duruthu Full Moon Poya" },
    { date: "2026-02-01", name: "Navam Full Moon Poya" },
    { date: "2026-03-02", name: "Medin Full Moon Poya" },
    { date: "2026-03-20", name: "Id-ul-Fitr (approx.)" },
    { date: "2026-04-13", name: "Sinhala & Tamil New Year Eve" },
    { date: "2026-04-14", name: "Sinhala & Tamil New Year" },
    { date: "2026-04-01", name: "Bak Full Moon Poya" },
    { date: "2026-05-01", name: "Vesak Full Moon Poya" },
    { date: "2026-05-02", name: "Day after Vesak" },
    { date: "2026-05-27", name: "Id-ul-Allah (approx.)" },
    { date: "2026-05-30", name: "Poson Full Moon Poya" },
    { date: "2026-06-29", name: "Esala Full Moon Poya" },
    { date: "2026-07-29", name: "Nikini Full Moon Poya" },
    { date: "2026-08-26", name: "Milad-un-Nabi (approx.)" },
    { date: "2026-08-27", name: "Binara Full Moon Poya" },
    { date: "2026-09-26", name: "Vap Full Moon Poya" },
    { date: "2026-10-09", name: "Deepavali (approx.)" },
    { date: "2026-10-25", name: "Il Full Moon Poya" },
    { date: "2026-11-24", name: "Unduvap Full Moon Poya" },
  ],
  2027: [
    { date: "2027-01-22", name: "Duruthu Full Moon Poya" },
    { date: "2027-02-20", name: "Navam Full Moon Poya" },
    { date: "2027-03-10", name: "Id-ul-Fitr (approx.)" },
    { date: "2027-03-22", name: "Medin Full Moon Poya" },
    { date: "2027-04-13", name: "Sinhala & Tamil New Year Eve" },
    { date: "2027-04-14", name: "Sinhala & Tamil New Year" },
    { date: "2027-04-20", name: "Bak Full Moon Poya" },
    { date: "2027-05-20", name: "Vesak Full Moon Poya" },
    { date: "2027-05-21", name: "Day after Vesak" },
    { date: "2027-06-16", name: "Id-ul-Allah (approx.)" },
    { date: "2027-06-18", name: "Poson Full Moon Poya" },
    { date: "2027-07-18", name: "Esala Full Moon Poya" },
    { date: "2027-08-15", name: "Milad-un-Nabi (approx.)" },
    { date: "2027-08-16", name: "Nikini Full Moon Poya" },
    { date: "2027-09-15", name: "Binara Full Moon Poya" },
    { date: "2027-10-14", name: "Vap Full Moon Poya" },
    { date: "2027-10-28", name: "Deepavali (approx.)" },
    { date: "2027-11-13", name: "Il Full Moon Poya" },
    { date: "2027-12-12", name: "Unduvap Full Moon Poya" },
  ],
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function sriLankaHolidaysForYears(years: number[]): Holiday[] {
  const out: Holiday[] = [];
  for (const year of years) {
    for (const f of FIXED) {
      out.push({
        date: `${year}-${pad(f.month)}-${pad(f.day)}`,
        name: f.name,
      });
    }
    const movable = MOVABLE[year] ?? [];
    out.push(...movable);
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return out;
}

export function defaultHolidayWindow(around = new Date()): Holiday[] {
  const y = around.getUTCFullYear();
  return sriLankaHolidaysForYears([y - 1, y, y + 1, y + 2]);
}

export function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, day] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export function addCalendarDays(d: Date, days: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function isWeekend(d: Date, weekendDays: readonly number[] = SRI_LANKA_WEEKEND_DAYS): boolean {
  return weekendDays.includes(d.getUTCDay());
}

export function isNonWorkingDay(
  d: Date,
  holidaySet: Set<string>,
  weekendDays: readonly number[] = SRI_LANKA_WEEKEND_DAYS,
): boolean {
  return isWeekend(d, weekendDays) || holidaySet.has(toDateKey(d));
}

/** Add working days (skip weekends + holidays). lag may be negative. */
export function addWorkingDays(
  start: Date,
  lagDays: number,
  holidaySet: Set<string>,
  weekendDays: readonly number[] = SRI_LANKA_WEEKEND_DAYS,
): Date {
  if (lagDays === 0) return new Date(start.getTime());
  const step = lagDays > 0 ? 1 : -1;
  let remaining = Math.abs(lagDays);
  let cursor = new Date(start.getTime());
  while (remaining > 0) {
    cursor = addCalendarDays(cursor, step);
    if (!isNonWorkingDay(cursor, holidaySet, weekendDays)) {
      remaining -= 1;
    }
  }
  return cursor;
}

export function workingDurationDays(
  start: Date,
  end: Date,
  holidaySet: Set<string>,
  weekendDays: readonly number[] = SRI_LANKA_WEEKEND_DAYS,
): number {
  if (end < start) return 0;
  let count = 0;
  let cursor = new Date(start.getTime());
  while (cursor <= end) {
    if (!isNonWorkingDay(cursor, holidaySet, weekendDays)) count += 1;
    cursor = addCalendarDays(cursor, 1);
  }
  return count;
}
