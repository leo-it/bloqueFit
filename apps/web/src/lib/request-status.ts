let pendingCount = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function beginRequest() {
  pendingCount += 1;
  emit();
}

export function endRequest() {
  pendingCount = Math.max(0, pendingCount - 1);
  emit();
}

export function getPendingCount() {
  return pendingCount;
}

export function subscribeRequests(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function trackRequest<T>(work: () => Promise<T>): Promise<T> {
  beginRequest();
  try {
    return await work();
  } finally {
    endRequest();
  }
}
