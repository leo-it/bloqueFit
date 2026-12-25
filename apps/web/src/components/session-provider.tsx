"use client";

import { api } from "@/lib/api";
import { getAccessToken, logout } from "@/lib/auth";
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
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const nextToken = await getAccessToken();
    if (!nextToken) {
      setMe(null);
      setToken(null);
      setLoading(false);
      return;
    }
    const profile = await api<Me>("/auth/sync", nextToken, { method: "POST" });
    setToken(nextToken);
    setMe(profile);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh().catch(() => {
      setMe(null);
      setToken(null);
      setLoading(false);
    });
  }, [refresh]);

  const signOut = useCallback(async () => {
    await logout();
    setMe(null);
    setToken(null);
    router.push("/");
  }, [router]);

  const value = useMemo(
    () => ({ me, token, loading, refresh, signOut }),
    [me, token, loading, refresh, signOut],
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
