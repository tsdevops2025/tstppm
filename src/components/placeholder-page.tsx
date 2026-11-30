type PlaceholderPageProps = {
  title: string;
  description: string;
  phaseNote?: string;
};

export function PlaceholderPage({
  title,
  description,
  phaseNote = "Scaffold placeholder — implement in upcoming MVP phases.",
}: PlaceholderPageProps) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <p className="mb-2 text-sm font-medium uppercase tracking-wide text-[var(--brand)]">
        TSTPPM
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
        {title}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{description}</p>
      <p className="mt-6 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
        {phaseNote}
      </p>
    </section>
  );
}
