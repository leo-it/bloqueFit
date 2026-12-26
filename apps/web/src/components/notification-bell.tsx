"use client";

import { Spinner } from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { NotificationItem } from "@/lib/types";
import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "./session-provider";

export function NotificationBell() {
  const { token } = useSession();
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!token) {
      return;
    }
    void api<{ count: number }>("/notifications/unread-count", token, { silent: true })
      .then((result) => setCount(result.count))
      .catch(() => setCount(0));
  }, [token, pathname]);

  return (
    <Link
      href="/notifications"
      className={`relative inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl border border-line bg-raised ${
        pathname.startsWith("/notifications") ? "text-accent" : "text-text"
      }`}
      aria-label={count > 0 ? `Notificaciones, ${count} sin leer` : "Notificaciones"}
    >
      <Bell aria-hidden="true" className="h-5 w-5" />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 rounded-full bg-danger px-1.5 text-xs font-bold text-bg">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

export function NotificationList({
  items,
  onRead,
  readingId = null,
}: {
  items: NotificationItem[];
  onRead: (id: string) => void;
  readingId?: string | null;
}) {
  if (items.length === 0) {
    return <p className="text-muted">No hay notificaciones para este filtro.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-line bg-raised p-3">
          <p className="font-semibold">{item.title}</p>
          <p className="text-muted">{item.body}</p>
          {item.readAt ? (
            <p className="mt-2 text-sm text-muted">Leída</p>
          ) : (
            <button
              type="button"
              className="mt-2 inline-flex min-h-touch items-center gap-2 text-sm font-semibold text-info underline disabled:opacity-50"
              disabled={readingId === item.id}
              onClick={() => onRead(item.id)}
            >
              {readingId === item.id ? <Spinner className="h-4 w-4" /> : null}
              Marcar como leída
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
