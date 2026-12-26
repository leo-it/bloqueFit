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

type CoachRow = CoachDirectory["coaches"][number];

export default function AdminCoachesPage() {
  const { me, token } = useSession();
  const [directory, setDirectory] = useState<CoachDirectory | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CoachRow | null>(null);
  const [busy, setBusy] = useState<"invite" | "delete" | null>(null);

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
    setBusy("invite");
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
    } finally {
      setBusy(null);
    }
  }

  async function confirmDelete() {
    if (!token || !pendingDelete) {
      return;
    }
    setBusy("delete");
    try {
      await api(`/coaches/${pendingDelete.id}/deactivate`, token, { method: "POST" });
      setPendingDelete(null);
      setMessage("Coach eliminado.");
      await load();
    } catch {
      setMessage("No pudimos eliminar a ese coach.");
    } finally {
      setBusy(null);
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
            <Button type="submit" className="self-end" loading={busy === "invite"}>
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
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold">{coach.displayName}</p>
                    <p className="text-muted">{coach.email}</p>
                    <p className="text-sm">{coach.role === "ADMIN" ? "Admin" : "Coach"}</p>
                  </div>
                  {coach.role === "COACH" ? (
                    <Button type="button" variant="danger" onClick={() => setPendingDelete(coach)}>
                      Eliminar
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {pendingDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md space-y-4">
            <h2 className="text-xl font-bold">Eliminar coach</h2>
            <p>
              Vas a eliminar a {pendingDelete.displayName} ({pendingDelete.email}). No va a poder
              entrar y deja de aparecer como coach.
            </p>
            {pendingDelete.studentCount > 0 ? (
              <p>
                Este coach tiene {pendingDelete.studentCount}{" "}
                {pendingDelete.studentCount === 1 ? "alumno vinculado" : "alumnos vinculados"}. Se
                corta el vínculo, pero se conservan rutinas, historial y pagos.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="danger" loading={busy === "delete"} onClick={() => void confirmDelete()}>
                Confirmar
              </Button>
              <Button type="button" variant="secondary" onClick={() => setPendingDelete(null)}>
                Cancelar
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </AppShell>
  );
}
