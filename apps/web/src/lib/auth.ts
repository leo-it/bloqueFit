import { initializeApp, getApps } from "firebase/app";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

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
  const user = getAuth(firebaseApp()).currentUser;
  if (!user) {
    return null;
  }
  return user.getIdToken();
}

async function postDevAuth(path: string, email: string, password: string): Promise<void> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error("AUTH_FAILED");
  }
  window.localStorage.setItem(DEV_KEY, email.trim().toLowerCase());
}

export async function loginDev(email: string, password: string): Promise<void> {
  await postDevAuth("/auth/dev-login", email, password);
}

export async function registerDev(email: string, password: string): Promise<void> {
  await postDevAuth("/auth/dev-register", email, password);
}

export async function loginEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(getAuth(firebaseApp()), email, password);
}

export async function registerEmail(email: string, password: string): Promise<void> {
  await createUserWithEmailAndPassword(getAuth(firebaseApp()), email, password);
}

export async function loginGoogle(): Promise<void> {
  await signInWithPopup(getAuth(firebaseApp()), new GoogleAuthProvider());
}

export async function logout(): Promise<void> {
  if (isDevBypass()) {
    window.localStorage.removeItem(DEV_KEY);
    return;
  }
  await signOut(getAuth(firebaseApp()));
}
