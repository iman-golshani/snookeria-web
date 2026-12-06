import Link from "next/link";

const sections = [
  { id: "professional", href: "/tournaments", label: "تور حرفه‌ای" },
  { id: "academy", href: "/live", label: "مسابقات داخلی" },
] as const;

export default function CompetitionSwitcher({
  active,
}: {
  active: (typeof sections)[number]["id"];
}) {
  return (
    <nav
      aria-label="بخش‌های مسابقات"
      dir="rtl"
      className="grid w-full grid-cols-2 gap-2"
    >
      {sections.map(({ id, href, label }) => {
        const selected = id === active;
        return (
          <Link
            key={id}
            href={href}
            aria-current={selected ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green)] ${
              selected
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-raised)]"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
