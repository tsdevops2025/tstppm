import Link from "next/link";
import { PMBOK_AREAS, type PmbokAreaSlug } from "@/lib/pmbok";

type ProjectHubNavProps = {
  projectId: string;
  projectKey: string;
  projectName: string;
  active?: PmbokAreaSlug | "overview" | "documents" | "dashboards";
};

export function ProjectHubNav({
  projectId,
  projectKey,
  projectName,
  active = "overview",
}: ProjectHubNavProps) {
  const base = `/projects/${projectId}`;
  const items: { href: string; label: string; key: string }[] = [
    { href: base, label: "Overview", key: "overview" },
    ...PMBOK_AREAS.map((area) => ({
      href: `${base}/${area.slug}`,
      label: area.short,
      key: area.slug,
    })),
    { href: `${base}/documents`, label: "Documents", key: "documents" },
    { href: `${base}/dashboards`, label: "Dashboards", key: "dashboards" },
  ];

  return (
    <div className="mb-8">
      <div className="mb-4">
        <p className="text-sm text-[var(--muted)]">
          <Link href="/projects" className="hover:text-[var(--foreground)]">
            Projects
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="font-mono text-[var(--foreground)]">{projectKey}</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
          {projectName}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Project hub · nine PMBOK knowledge areas
        </p>
      </div>
      <nav
        className="flex flex-wrap gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5"
        aria-label="Project knowledge areas"
      >
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`rounded-md px-2.5 py-1.5 text-sm transition ${
                isActive
                  ? "bg-[var(--brand)] text-white"
                  : "text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
