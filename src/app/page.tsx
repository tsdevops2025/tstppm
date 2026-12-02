import Link from "next/link";

export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-16">
      <p className="text-sm font-medium uppercase tracking-wide text-[var(--brand)]">
        Internal IT delivery
      </p>
      <h1 className="text-4xl font-semibold tracking-tight text-[var(--foreground)] sm:text-5xl">
        TSTPPM
      </h1>
      <p className="max-w-xl text-lg leading-relaxed text-[var(--muted)]">
        Portfolio planning and issue tracking in one place — boards, Gantt,
        calendars, and delivery dashboards for internal IT teams.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/portfolio"
          className="rounded-md bg-[var(--brand)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
        >
          Open portfolio
        </Link>
        <Link
          href="/login"
          className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
        >
          Sign in
        </Link>
      </div>
    </section>
  );
}
