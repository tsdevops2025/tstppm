export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--muted)]">
      {label}
    </p>
  );
}
