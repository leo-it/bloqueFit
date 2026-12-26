"use client";

import { AppShell } from "@/components/app-shell";
import { NotificationList } from "@/components/notification-bell";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { NotificationItem } from "@/lib/types";
import { useEffect, useState } from "react";

const FILTERS = [
  { id: "all", label: "Todas" },
  { id: "unread", label: "No leídas" },
  { id: "PAYMENT_ALERT", label: "Pagos" },
  { id: "FEEDBACK_SENT", label: "Feedback" },
  { id: "ROUTINE_UPDATED", label: "Rutinas" },
  { id: "VIDEO_ADDED", label: "Videos" },
  { id: "COACH_MESSAGE", label: "Mensajes" },
];

export default function NotificationsPage() {
  const { token } = useSession();
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [readingId, setReadingId] = useState<string | null>(null);

  async function load(nextFilter = filter) {
    if (!token) {
      return;
    }
    const params = new URLSearchParams();
    if (nextFilter === "unread") {
      params.set("unreadOnly", "true");
    } else if (nextFilter !== "all") {
      params.set("type", nextFilter);
    }
    const query = params.toString();
    const result = await api<NotificationItem[]>(
      `/notifications${query ? `?${query}` : ""}`,
      token,
    );
    setItems(result);
  }

  useEffect(() => {
    void load();
  }, [token, filter]);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-3xl font-bold">Notificaciones</h1>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={filter === item.id ? "primary" : "secondary"}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <NotificationList
          items={items}
          readingId={readingId}
          onRead={(id) => {
            if (!token) {
              return;
            }
            setReadingId(id);
            void api(`/notifications/${id}/read`, token, { method: "PATCH" })
              .then(() => load())
              .finally(() => setReadingId(null));
          }}
        />
      </div>
    </AppShell>
  );
}
