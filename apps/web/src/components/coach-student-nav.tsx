"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function CoachStudentNav({ studentId }: { studentId: string }) {
  const pathname = usePathname();
  const links = [
    { href: `/coach/students/${studentId}`, label: "Planilla" },
    { href: `/coach/students/${studentId}/history`, label: "Historial" },
  ];

  return (
    <nav aria-label="Alumno" className="flex flex-wrap gap-2">
      {links.map((link) => {
        const active =
          link.href.endsWith("/history")
            ? pathname.startsWith(link.href)
            : pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`inline-flex min-h-touch items-center rounded-xl px-4 font-semibold ${
              active ? "bg-accent text-accentText" : "border border-line bg-raised text-text"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
