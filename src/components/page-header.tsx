import Link from "next/link";

type PageHeaderProps = {
  title: string;
  description: string;
  actions?: React.ReactNode;
  breadcrumb?: { href: string; label: string }[];
};

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        {breadcrumb && breadcrumb.length > 0 ? (
          <nav className="mb-2 flex flex-wrap items-center gap-1 text-sm text-[var(--muted)]" aria-label="Breadcrumb">
            {breadcrumb.map((crumb, index) => (
              <span key={crumb.href} className="flex items-center gap-1">
                {index > 0 ? <span aria-hidden="true">/</span> : null}
                <Link href={crumb.href} className="hover:text-[var(--foreground)]">
                  {crumb.label}
                </Link>
              </span>
            ))}
          </nav>
        ) : (
          <p className="mb-2 text-sm font-medium uppercase tracking-wide text-[var(--brand)]">
            TSTPPM
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--muted)]">
          {description}
        </p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
