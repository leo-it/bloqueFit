"use client";

import { Spinner } from "@/components/ui/spinner";
import { getPendingCount, subscribeRequests } from "@/lib/request-status";
import { useEffect, useState, useSyncExternalStore } from "react";

function usePendingRequests() {
  return useSyncExternalStore(subscribeRequests, getPendingCount, () => 0);
}

export function LoadingOverlay() {
  const pending = usePendingRequests();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pending === 0) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 80);
    return () => window.clearTimeout(timer);
  }, [pending]);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-bg/70 p-4 backdrop-blur-[2px]"
      role="status"
      aria-live="polite"
      aria-label="Cargando"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-5 shadow-sm">
        <Spinner className="h-8 w-8" />
        <p className="text-sm font-medium text-muted">Cargando…</p>
      </div>
    </div>
  );
}
