"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { Feedback, StudentSummary } from "@/lib/types";
import { createStudentSchema } from "@bloquefit/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const STATUS_LABEL = {
  PAID: "Al día",
  PENDING: "Pendiente",
  OVERDUE: "Vencido",
};

export default function CoachHomePage() {
  const { token } = useSession();
  const router = useRouter();
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function load() {
    if (!token) {
      return;
    }
    const [nextStudents, nextFeedbacks] = await Promise.all([
      api<StudentSummary[]>("/students", token),
      api<Feedback[]>("/feedbacks", token),
    ]);
    setStudents(nextStudents);
    setFeedbacks(nextFeedbacks);
  }

  useEffect(() => {
    void load().catch(() => setMessage("No pudimos cargar el panel."));
  }, [token]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    const parsed = createStudentSchema.safeParse({ email, displayName });
    if (!parsed.success) {
      setMessage("Email o nombre inválido.");
      return;
    }
    setBusyKey("create");
    try {
      await api("/students", token, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setEmail("");
      setDisplayName("");
      setMessage(null);
      await load();
    } catch (error) {
      if (error instanceof ApiError && error.message === "EMAIL_IS_COACH") {
        setMessage("Ese email pertenece a un coach.");
        return;
      }
      setMessage("No pudimos dar de alta al alumno.");
    } finally {
      setBusyKey(null);
    }
  }

  async function cyclePayment(student: StudentSummary) {
    if (!token || !student.paymentId) {
      return;
    }
    const next =
      student.paymentStatus === "PAID"
        ? "PENDING"
        : student.paymentStatus === "PENDING"
          ? "OVERDUE"
          : "PAID";
    setBusyKey(`payment-${student.id}`);
    try {
      await api(`/payments/${student.paymentId}`, token, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      await load();
    } finally {
      setBusyKey(null);
    }
  }

  async function changeRoutine(studentId: string) {
    if (!token) {
      return;
    }
    setBusyKey(`routine-${studentId}`);
    try {
      await api(`/students/${studentId}/routines/current`, token, { method: "POST" });
      router.push(`/coach/students/${studentId}`);
    } finally {
      setBusyKey(null);
    }
  }

  async function sendMessage(studentId: string) {
    if (!token) {
      return;
    }
    const body = drafts[studentId]?.trim();
    if (!body) {
      setMessage("Escribí un mensaje antes de enviarlo.");
      return;
    }
    setBusyKey(`message-${studentId}`);
    try {
      await api(`/students/${studentId}/messages`, token, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setDrafts((current) => ({ ...current, [studentId]: "" }));
      setMessage("Mensaje enviado.");
    } finally {
      setBusyKey(null);
    }
  }

  async function setAccess(student: StudentSummary, active: boolean) {
    if (!token) {
      return;
    }
    setBusyKey(`access-${student.id}`);
    try {
      await api(`/students/${student.id}/access`, token, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      await load();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <AppShell>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold">Alumnos</h1>
          <Card>
            <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => void onCreate(event)}>
              <Input label="Email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input
                label="Nombre"
                name="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <Button type="submit" className="self-end" loading={busyKey === "create"}>
                Dar de alta
              </Button>
            </form>
          </Card>
          {message ? <p role="status">{message}</p> : null}
          <ul className="space-y-3">
            {students.map((student) => (
              <li key={student.id}>
                <Card className="space-y-3">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <Link href={`/coach/students/${student.id}`} className="text-xl font-semibold underline">
                        {student.displayName}
                      </Link>
                      <p className="text-muted">{student.email}</p>
                      {student.deactivated ? (
                        <p className="text-sm text-danger">Dado de baja</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-line px-3 py-1 text-sm">
                        {STATUS_LABEL[student.paymentStatus]} · {student.period}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        loading={busyKey === `payment-${student.id}`}
                        onClick={() => void cyclePayment(student)}
                      >
                        Cambiar pago
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      loading={busyKey === `routine-${student.id}`}
                      onClick={() => void changeRoutine(student.id)}
                    >
                      Cambiar rutina
                    </Button>
                    {student.deactivated ? (
                      <Button
                        type="button"
                        variant="secondary"
                        loading={busyKey === `access-${student.id}`}
                        onClick={() => void setAccess(student, true)}
                      >
                        Dar de alta
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="danger"
                        loading={busyKey === `access-${student.id}`}
                        onClick={() => void setAccess(student, false)}
                      >
                        Dar de baja
                      </Button>
                    )}
                  </div>
                  <div className="grid gap-2 md:grid-cols-[1fr_auto]">
                    <label className="flex flex-col gap-2 text-sm font-medium">
                      Mensaje para {student.displayName}
                      <textarea
                        className="min-h-20 rounded-xl border border-line bg-bg p-3 text-base"
                        maxLength={500}
                        value={drafts[student.id] ?? ""}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [student.id]: event.target.value }))
                        }
                      />
                    </label>
                    <Button
                      type="button"
                      variant="secondary"
                      className="self-end"
                      loading={busyKey === `message-${student.id}`}
                      onClick={() => void sendMessage(student.id)}
                    >
                      Enviar notificación
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </div>
        <Card>
          <h2 className="text-xl font-bold">Feedback reciente</h2>
          <ul className="mt-3 space-y-3">
            {feedbacks.map((item) => (
              <li key={item.id} className="rounded-xl bg-raised p-3">
                <p className="font-semibold">
                  {item.studentName} · {item.exerciseName}
                </p>
                <p className="text-muted">
                  RPE {item.rpe}
                  {item.weightKg !== null ? ` · ${item.weightKg} kg` : ""}
                </p>
                {item.notes ? <p>{item.notes}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
