"use client";

import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { isCoachRole } from "@/lib/types";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";
import { NotificationBell } from "./notification-bell";

const studentLinks = [
  { href: "/student", label: "Inicio" },
  { href: "/student/train", label: "Entrenar" },
  { href: "/student/history", label: "Historial" },
  { href: "/progress", label: "Progreso" },
  { href: "/notifications", label: "Avisos" },
];

const coachLinks = [
  { href: "/coach", label: "Alumnos" },
  { href: "/notifications", label: "Avisos" },
];

const adminLinks = [
  { href: "/coach", label: "Alumnos" },
  { href: "/coach/coaches", label: "Coaches" },
  { href: "/notifications", label: "Avisos" },
];

function isActivePath(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }
  if (href === "/student" || href === "/coach") {
    return href === "/coach" && pathname.startsWith("/coach/students");
  }
  return pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const { me, loading, signOut, selectedCoachId, setSelectedCoachId } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !me) {
      router.replace("/");
    }
  }, [loading, me, router]);

  if (loading || !me) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
          <Spinner className="h-8 w-8" />
          <p className="text-muted">Cargando sesión…</p>
        </div>
      </main>
    );
  }

  const links = me.role === "ADMIN" ? adminLinks : isCoachRole(me.role) ? coachLinks : studentLinks;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-r border-line bg-surface p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:gap-4 lg:overflow-y-auto">
        <p className="text-xl font-bold">BloqueFit</p>
        <p className="text-sm text-muted">{me.displayName}</p>
        {me.role === "STUDENT" && me.coaches.length > 1 ? (
          <label className="flex flex-col gap-2 text-sm font-medium">
            Coach
            <select
              className="min-h-touch rounded-xl border border-line bg-bg px-3 text-base"
              value={selectedCoachId ?? ""}
              onChange={(event) => setSelectedCoachId(event.target.value)}
            >
              {me.coaches.map((coach) => (
                <option key={coach.id} value={coach.id}>
                  {coach.displayName}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <nav aria-label="Principal" className="flex flex-col gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`min-h-touch rounded-xl px-3 py-2 font-medium ${
                isActivePath(pathname, link.href) ? "bg-raised text-accent" : "text-text"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2">
          <Link
            href="/account/password"
            className={`min-h-touch rounded-xl px-3 py-2 font-medium ${
              pathname.startsWith("/account/password") ? "bg-raised text-accent" : "text-text"
            }`}
          >
            Contraseña
          </Link>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Button variant="secondary" onClick={() => void signOut()}>
              Salir
            </Button>
          </div>
        </div>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
          <p className="text-lg font-bold">BloqueFit</p>
          <div className="flex items-center gap-2">
            <Link href="/account/password" className="text-sm font-semibold text-accent">
              Contraseña
            </Link>
            <NotificationBell />
            <Button variant="ghost" onClick={() => void signOut()}>
              Salir
            </Button>
          </div>
        </header>
        {me.role === "STUDENT" && me.coaches.length > 1 ? (
          <div className="border-b border-line px-4 py-3 lg:hidden">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Coach
              <select
                className="min-h-touch rounded-xl border border-line bg-bg px-3 text-base"
                value={selectedCoachId ?? ""}
                onChange={(event) => setSelectedCoachId(event.target.value)}
              >
                {me.coaches.map((coach) => (
                  <option key={coach.id} value={coach.id}>
                    {coach.displayName}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        <main className="flex-1 px-4 py-4 pb-32 lg:px-8 lg:pb-8">{children}</main>
        <nav
          aria-label="Principal móvil"
          className="fixed inset-x-0 bottom-0 grid border-t border-line bg-surface lg:hidden"
          style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`flex min-h-touch items-center justify-center px-1 text-center text-sm font-semibold ${
                isActivePath(pathname, link.href) ? "text-accent" : "text-muted"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
