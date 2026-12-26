const STORAGE_KEY = "bloquefit.selectedCoachId";

export function readSelectedCoachId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(STORAGE_KEY);
}

export function writeSelectedCoachId(coachId: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  if (!coachId) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, coachId);
}

export function withCoachQuery(path: string, coachId: string | null): string {
  if (!coachId) {
    return path;
  }
  return path.includes("?") ? `${path}&coachId=${coachId}` : `${path}?coachId=${coachId}`;
}
