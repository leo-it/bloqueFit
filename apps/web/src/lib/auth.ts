import { initializeApp, getApps } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from "firebase/auth";
import { trackRequest } from "@/lib/request-status";

const DEV_KEY = "bloquefit.dev.email";
const REMEMBER_KEY = "bloquefit.remember.credentials";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3011";

export type RememberedCredentials = {
  email: string;
  password: string;
};

export function loadRememberedCredentials(): RememberedCredentials | null {
  const raw = window.localStorage.getItem(REMEMBER_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as RememberedCredentials;
    if (!parsed.email || !parsed.password) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveRememberedCredentials(email: string, password: string): void {
  window.localStorage.setItem(
    REMEMBER_KEY,
    JSON.stringify({ email: email.trim().toLowerCase(), password }),
  );
}

export function clearRememberedCredentials(): void {
  window.localStorage.removeItem(REMEMBER_KEY);
}

export function isDevBypass(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_DEV_BYPASS === "true";
}

function firebaseApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }
  return initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });
}

export async function getAccessToken(): Promise<string | null> {
  if (isDevBypass()) {
    const email = window.localStorage.getItem(DEV_KEY);
    return email ? `dev:${email}` : null;
  }
  const auth = getAuth(firebaseApp());
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    return null;
  }
  return user.getIdToken();
}

async function withAuthRequest<T>(work: () => Promise<T>): Promise<T> {
  return trackRequest(work);
}

async function postDevAuth(path: string, email: string, password: string): Promise<void> {
  await withAuthRequest(async () => {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      throw new Error("AUTH_FAILED");
    }
    window.localStorage.setItem(DEV_KEY, email.trim().toLowerCase());
  });
}

async function postJson(path: string, body: unknown, token?: string): Promise<void> {
  await withAuthRequest(async () => {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      throw new Error("AUTH_FAILED");
    }
  });
}

export async function loginDev(email: string, password: string): Promise<void> {
  await postDevAuth("/auth/dev-login", email, password);
}

export async function registerDev(email: string, password: string): Promise<void> {
  await postDevAuth("/auth/dev-register", email, password);
}

export async function loginEmail(email: string, password: string): Promise<void> {
  await withAuthRequest(() => signInWithEmailAndPassword(getAuth(firebaseApp()), email, password));
}

export async function registerEmail(email: string, password: string): Promise<void> {
  await withAuthRequest(() => createUserWithEmailAndPassword(getAuth(firebaseApp()), email, password));
}

export async function loginGoogle(): Promise<void> {
  await withAuthRequest(() => signInWithPopup(getAuth(firebaseApp()), new GoogleAuthProvider()));
}

export function canChangePassword(): boolean {
  if (isDevBypass()) {
    return true;
  }
  const user = getAuth(firebaseApp()).currentUser;
  return Boolean(user?.providerData.some((provider) => provider.providerId === "password"));
}

export async function requestPasswordReset(email: string): Promise<void> {
  await withAuthRequest(() =>
    sendPasswordResetEmail(getAuth(firebaseApp()), email.trim().toLowerCase(), {
      url: window.location.origin,
    }),
  );
}

export async function resetPasswordDev(email: string, password: string): Promise<void> {
  await postJson("/auth/dev-reset-password", { email, password });
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  if (isDevBypass()) {
    const token = await getAccessToken();
    if (!token) {
      throw new Error("AUTH_FAILED");
    }
    await postJson("/auth/dev-change-password", { currentPassword, newPassword }, token);
    return;
  }
  const user = getAuth(firebaseApp()).currentUser;
  if (!user?.email) {
    throw new Error("AUTH_FAILED");
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await withAuthRequest(async () => {
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  });
}

export async function logout(): Promise<void> {
  if (isDevBypass()) {
    window.localStorage.removeItem(DEV_KEY);
    return;
  }
  await signOut(getAuth(firebaseApp()));
}
