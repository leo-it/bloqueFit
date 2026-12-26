"use client";

import { AppShell } from "@/components/app-shell";
import { useSession } from "@/components/session-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api";
import {
  canChangePassword,
  changePassword,
  loadRememberedCredentials,
  saveRememberedCredentials,
} from "@/lib/auth";
import { passwordSchema, profileSchema } from "@bloquefit/shared";
import { FormEvent, useEffect, useState } from "react";

const PASSWORD_HINT =
  "8 a 20 caracteres, con mayúscula, minúscula, número y un símbolo.";

const ROLE_LABEL = {
  ADMIN: "Admin",
  COACH: "Coach",
  STUDENT: "Alumno",
};

export default function AccountPage() {
  const { me, token, refresh, signOut } = useSession();
  const [age, setAge] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const allowed = canChangePassword();

  useEffect(() => {
    if (!me) {
      return;
    }
    setAge(me.age?.toString() ?? "");
    setHeightCm(me.heightCm?.toString() ?? "");
    setWeightKg(me.weightKg?.toString() ?? "");
  }, [me]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    const payload = {
      age: age ? Number(age) : null,
      heightCm: heightCm ? Number(heightCm) : null,
      weightKg: weightKg ? Number(weightKg) : null,
    };
    const parsed = profileSchema.safeParse(payload);
    if (!parsed.success) {
      setProfileMessage("Revisá edad, altura o peso.");
      return;
    }
    setSavingProfile(true);
    try {
      await api("/me/profile", token, {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      await refresh();
      setProfileMessage("Datos guardados.");
    } catch {
      setProfileMessage("No pudimos guardar tus datos.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      setPasswordError(PASSWORD_HINT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden.");
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      const remembered = loadRememberedCredentials();
      if (remembered) {
        saveRememberedCredentials(remembered.email, newPassword);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Contraseña actualizada.");
    } catch {
      setPasswordError("No pudimos cambiar la contraseña. Revisá la actual y la nueva.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-3xl font-bold">Perfil</h1>
        <Card className="space-y-1">
          <p className="text-xl font-semibold">{me?.displayName}</p>
          <p className="text-muted">{me?.email}</p>
          <p className="text-sm text-muted">{me ? ROLE_LABEL[me.role] : ""}</p>
        </Card>
        {me?.role === "STUDENT" ? (
          <Card>
            <h2 className="text-xl font-bold">Tus datos</h2>
            <p className="mt-1 text-sm text-muted">Opcionales. Sirven para que tu coach ajuste la carga.</p>
            <form className="mt-3 grid gap-3" onSubmit={(event) => void saveProfile(event)}>
              <Input label="Edad" name="age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
              <Input
                label="Altura (cm)"
                name="heightCm"
                inputMode="numeric"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
              />
              <Input
                label="Peso (kg)"
                name="weightKg"
                inputMode="decimal"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
              <Button type="submit" loading={savingProfile}>
                Guardar datos
              </Button>
            </form>
            {profileMessage ? (
              <p className="mt-2" role="status">
                {profileMessage}
              </p>
            ) : null}
          </Card>
        ) : null}
        <Card>
          <h2 className="text-xl font-bold">Contraseña</h2>
          {allowed ? (
            <form className="mt-3 space-y-4" onSubmit={(event) => void savePassword(event)}>
              <PasswordInput
                label="Contraseña actual"
                name="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                minLength={8}
                maxLength={72}
              />
              <PasswordInput
                label="Nueva contraseña"
                name="newPassword"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
                maxLength={20}
              />
              <PasswordInput
                label="Repetí la nueva contraseña"
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
                maxLength={20}
              />
              <p className="text-sm text-muted">{PASSWORD_HINT}</p>
              {passwordError ? (
                <p role="alert" className="text-danger">
                  {passwordError}
                </p>
              ) : null}
              {passwordMessage ? <p role="status">{passwordMessage}</p> : null}
              <Button type="submit" className="w-full" loading={savingPassword}>
                Guardar contraseña
              </Button>
            </form>
          ) : (
            <p className="mt-2">Esta cuenta entra con Google. La contraseña se cambia desde tu cuenta de Google.</p>
          )}
        </Card>
        <Button type="button" variant="secondary" className="w-full" onClick={() => void signOut()}>
          Salir
        </Button>
      </div>
    </AppShell>
  );
}
