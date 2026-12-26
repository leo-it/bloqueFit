"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import {
  clearRememberedCredentials,
  isDevBypass,
  loadRememberedCredentials,
  loginDev,
  loginEmail,
  loginGoogle,
  registerDev,
  registerEmail,
  requestPasswordReset,
  resetPasswordDev,
  saveRememberedCredentials,
} from "@/lib/auth";
import { passwordSchema } from "@bloquefit/shared";
import { useSession } from "@/components/session-provider";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const PASSWORD_HINT =
  "Para crear cuenta: 8 a 20 caracteres, con mayúscula, minúscula, número y un símbolo.";

export default function LoginPage() {
  const { me, loading, refresh } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("coach@bloquefit.local");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"login" | "register" | "google" | "recover" | null>(null);
  const dev = isDevBypass();

  useEffect(() => {
    const saved = loadRememberedCredentials();
    if (saved) {
      setEmail(saved.email);
      setPassword(saved.password);
      setRemember(true);
    }
  }, []);

  useEffect(() => {
    if (!loading && me) {
      router.replace(me.role === "STUDENT" ? "/student/train" : "/coach");
    }
  }, [loading, me, router]);

  function persistRememberChoice() {
    if (remember) {
      saveRememberedCredentials(email, password);
      return;
    }
    clearRememberedCredentials();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy("login");
    try {
      if (dev) {
        await loginDev(email, password);
      } else {
        await loginEmail(email, password);
      }
      persistRememberChoice();
      await refresh();
    } catch {
      setError("No pudimos iniciar sesión. Revisá email, contraseña o si la cuenta está dada de baja.");
    } finally {
      setBusy(null);
    }
  }

  async function onRecover(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (dev) {
      const parsed = passwordSchema.safeParse(password);
      if (!parsed.success) {
        setError(PASSWORD_HINT);
        return;
      }
      if (password !== confirmPassword) {
        setError("Las contraseñas no coinciden.");
        return;
      }
      setBusy("recover");
      try {
        await resetPasswordDev(email, password);
        setRecovering(false);
        setConfirmPassword("");
        setMessage("Contraseña actualizada. Ya podés ingresar.");
      } catch {
        setError("No pudimos restablecer la contraseña. Revisá el email.");
      } finally {
        setBusy(null);
      }
      return;
    }
    setBusy("recover");
    try {
      await requestPasswordReset(email);
      setMessage("Si el email está registrado, te mandamos un enlace para elegir una nueva contraseña.");
    } catch {
      setError("No pudimos enviar el mail de recupero. Revisá el email e intentá de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-6">
      <Card className="space-y-5">
        <div>
          <h1 className="text-3xl font-bold">BloqueFit</h1>
          <p className="mt-2 text-muted">Entrená con claridad. Seguí tu progreso sin planillas.</p>
        </div>
        {recovering ? (
          <form className="space-y-4" onSubmit={(event) => void onRecover(event)}>
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            {dev ? (
              <>
                <PasswordInput
                  label="Nueva contraseña"
                  name="newPassword"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
              </>
            ) : (
              <p className="text-sm text-muted">
                Te vamos a mandar un mail para que elijas una nueva contraseña.
              </p>
            )}
            {error ? (
              <p role="alert" className="text-danger">
                {error}
              </p>
            ) : null}
            {message ? <p role="status">{message}</p> : null}
            <Button type="submit" className="w-full" loading={busy === "recover"}>
              {dev ? "Guardar nueva contraseña" : "Enviar mail de recupero"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setRecovering(false);
                setError(null);
                setMessage(null);
              }}
            >
              Volver al ingreso
            </Button>
          </form>
        ) : (
          <>
            <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <PasswordInput
                label="Contraseña"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                maxLength={72}
              />
              <p className="text-sm text-muted">{PASSWORD_HINT}</p>
              <label className="flex min-h-touch items-center gap-3 text-sm font-medium">
                <input
                  type="checkbox"
                  name="remember"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="h-5 w-5 accent-accent"
                />
                Recordar contraseña
              </label>
              {dev ? (
                <p className="text-sm text-muted">
                  Cuentas de prueba: coach@bloquefit.local (admin), lucia@bloquefit.local o
                  martin@bloquefit.local. Contraseña: bloquefit
                </p>
              ) : null}
              {error ? (
                <p role="alert" className="text-danger">
                  {error}
                </p>
              ) : null}
              {message ? <p role="status">{message}</p> : null}
              <Button type="submit" className="w-full" loading={busy === "login"}>
                Ingresar
              </Button>
            </form>
            <button
              type="button"
              className="text-sm font-medium text-accent underline"
              onClick={() => {
                setRecovering(true);
                setError(null);
                setMessage(null);
                setPassword("");
                setConfirmPassword("");
              }}
            >
              Olvidé mi contraseña
            </button>
            <div className="space-y-3">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                loading={busy === "register"}
                onClick={() => {
                  const parsed = passwordSchema.safeParse(password);
                  if (!parsed.success) {
                    setError(PASSWORD_HINT);
                    return;
                  }
                  setBusy("register");
                  void (dev ? registerDev(email, password) : registerEmail(email, password))
                    .then(() => {
                      persistRememberChoice();
                      return refresh();
                    })
                    .catch(() =>
                      setError("No pudimos crear la cuenta. Revisá el email y la contraseña."),
                    )
                    .finally(() => setBusy(null));
                }}
              >
                Crear cuenta
              </Button>
              {dev ? null : (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  loading={busy === "google"}
                  onClick={() => {
                    setBusy("google");
                    void loginGoogle()
                      .then(() => refresh())
                      .catch(() => setError("No pudimos entrar con Google."))
                      .finally(() => setBusy(null));
                  }}
                >
                  Continuar con Google
                </Button>
              )}
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
