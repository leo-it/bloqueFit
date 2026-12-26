import { trackRequest } from "@/lib/request-status";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3011";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type ApiInit = RequestInit & {
  silent?: boolean;
};

export async function api<T>(path: string, token: string, init?: ApiInit): Promise<T> {
  const { silent, ...requestInit } = init ?? {};
  const run = async () => {
    const response = await fetch(`${API_URL}${path}`, {
      ...requestInit,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(requestInit.headers ?? {}),
      },
    });
    if (!response.ok) {
      let detail = "REQUEST_FAILED";
      try {
        const payload = (await response.json()) as { detail?: string };
        detail = payload.detail ?? detail;
      } catch {
        detail = "REQUEST_FAILED";
      }
      throw new ApiError(detail, response.status);
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  };
  if (silent) {
    return run();
  }
  return trackRequest(run);
}
