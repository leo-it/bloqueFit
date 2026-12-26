"use client";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PasswordInput } from "@/components/ui/password-input";
import { canChangePassword, changePassword, loadRememberedCredentials, saveRememberedCredentials } from "@/lib/auth";
import { passwordSchema } from "@bloquefit/shared";
import { FormEvent, useState } from "react";

const PASSWORD_HINT =
  "8 a 20 caracteres, con mayúscula, minúscula, número y un símbolo.";

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const allowed = canChangePassword();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      setError(PASSWORD_HINT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      const remembered = loadRememberedCredentials();
      if (remembered) {
        saveRememberedCredentials(remembered.email, newPassword);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Contraseña actualizada.");
    } catch {
      setError("No pudimos cambiar la contraseña. Revisá la actual y la nueva.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-3xl font-bold">Cambiar contraseña</h1>
        {allowed ? (
          <Card>
            <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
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
              {error ? (
                <p role="alert" className="text-danger">
                  {error}
                </p>
              ) : null}
              {message ? <p role="status">{message}</p> : null}
              <Button type="submit" className="w-full" loading={saving}>
                Guardar contraseña
              </Button>
            </form>
          </Card>
        ) : (
          <Card>
            <p>Esta cuenta entra con Google. La contraseña se cambia desde tu cuenta de Google.</p>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
