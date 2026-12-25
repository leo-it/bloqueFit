"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { CoachDirectory } from "@/lib/types";
import { inviteCoachSchema } from "@bloquefit/shared";
import { FormEvent, useEffect, useState } from "react";

export default function AdminCoachesPage() {
  const { me, token } = useSession();
  const [directory, setDirectory] = useState<CoachDirectory | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    if (!token) {
      return;
    }
    const next = await api<CoachDirectory>("/coaches", token);
    setDirectory(next);
  }

  useEffect(() => {
    if (!token || me?.role !== "ADMIN") {
      return;
    }
    void load().catch(() => setMessage("No pudimos cargar los coaches."));
  }, [token, me?.role]);

  async function onInvite(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    const parsed = inviteCoachSchema.safeParse({ email });
    if (!parsed.success) {
      setMessage("Email inválido.");
      return;
    }
    try {
      await api("/coaches/invites", token, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setEmail("");
      setMessage("Invitación enviada. El coach queda activo cuando entra con ese email.");
      await load();
    } catch {
      setMessage("No pudimos invitar a ese coach.");
    }
  }

  if (me && me.role !== "ADMIN") {
    return (
      <AppShell>
        <p>Solo un admin puede gestionar coaches.</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Coaches</h1>
        <Card>
          <form className="grid gap-3 md:grid-cols-[1fr_auto]" onSubmit={(event) => void onInvite(event)}>
            <Input
              label="Email del coach"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" className="self-end">
              Invitar coach
            </Button>
          </form>
        </Card>
        {message ? <p role="status">{message}</p> : null}
        <Card>
          <h2 className="text-xl font-bold">Invitaciones pendientes</h2>
          <ul className="mt-3 space-y-2">
            {(directory?.invites ?? []).map((invite) => (
              <li key={invite.id} className="rounded-xl bg-raised p-3">
                {invite.email}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="text-xl font-bold">Coaches activos</h2>
          <ul className="mt-3 space-y-2">
            {(directory?.coaches ?? []).map((coach) => (
              <li key={coach.id} className="rounded-xl bg-raised p-3">
                <p className="font-semibold">{coach.displayName}</p>
                <p className="text-muted">{coach.email}</p>
                <p className="text-sm">{coach.role === "ADMIN" ? "Admin" : "Coach"}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
