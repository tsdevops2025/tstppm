import Link from "next/link";

const links = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/projects", label: "Projects" },
  { href: "/products", label: "Products" },
  { href: "/organisations", label: "Organisations" },
  { href: "/stakeholders", label: "Stakeholders" },
  { href: "/skills", label: "Skills" },
  { href: "/issues", label: "Issues" },
  { href: "/board", label: "Board" },
  { href: "/gantt", label: "Gantt" },
  { href: "/calendar", label: "Calendar" },
  { href: "/dashboards", label: "Dashboards" },
] as const;

export function AppNav() {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-[var(--brand)]">
          TSTPPM
        </Link>
        <nav className="flex flex-wrap gap-1 text-sm" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-2.5 py-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-2 text-sm">
          <Link
            href="/login"
            className="rounded-md px-2.5 py-1.5 text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}
