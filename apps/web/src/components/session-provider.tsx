"use client";

import { api } from "@/lib/api";
import { getAccessToken, logout } from "@/lib/auth";
import { trackRequest } from "@/lib/request-status";
import { readSelectedCoachId, writeSelectedCoachId } from "@/lib/coach-selection";
import { Me } from "@/lib/types";
import { useRouter } from "next/navigation";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type SessionContextValue = {
  me: Me | null;
  token: string | null;
  loading: boolean;
  selectedCoachId: string | null;
  setSelectedCoachId: (coachId: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

function resolveCoachId(profile: Me | null): string | null {
  if (!profile || profile.role !== "STUDENT" || profile.coaches.length === 0) {
    return null;
  }
  const stored = readSelectedCoachId();
  if (stored && profile.coaches.some((coach) => coach.id === stored)) {
    return stored;
  }
  return profile.coaches[0]?.id ?? null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCoachId, setSelectedCoachIdState] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    await trackRequest(async () => {
      const nextToken = await getAccessToken();
      if (!nextToken) {
        setMe(null);
        setToken(null);
        setSelectedCoachIdState(null);
        setLoading(false);
        return;
      }
      const profile = await api<Me>("/auth/sync", nextToken, { method: "POST", silent: true });
      const nextCoachId = resolveCoachId(profile);
      writeSelectedCoachId(nextCoachId);
      setToken(nextToken);
      setMe(profile);
      setSelectedCoachIdState(nextCoachId);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    void refresh().catch(() => {
      setMe(null);
      setToken(null);
      setSelectedCoachIdState(null);
      setLoading(false);
    });
  }, [refresh]);

  const setSelectedCoachId = useCallback((coachId: string) => {
    writeSelectedCoachId(coachId);
    setSelectedCoachIdState(coachId);
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    writeSelectedCoachId(null);
    setMe(null);
    setToken(null);
    setSelectedCoachIdState(null);
    router.push("/");
  }, [router]);

  const value = useMemo(
    () => ({ me, token, loading, selectedCoachId, setSelectedCoachId, refresh, signOut }),
    [me, token, loading, selectedCoachId, setSelectedCoachId, refresh, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("SESSION_REQUIRED");
  }
  return ctx;
}
