import { BASE } from "./base";

/** Built with NEXT_PUBLIC_API=1 the site talks to its server; without it, everything stays in the browser. */
export const LIVE = process.env.NEXT_PUBLIC_API === "1";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const raw = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: "same-origin",
      headers: { ...(body !== undefined && !raw ? { "content-type": "application/json" } : {}), ...headers },
      body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Polaris could not be reached. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const first = data?.fields?.[0];
    const detail = first && first.message !== data.error ? ` ${first.path ? `${first.path}: ` : ""}${first.message}` : "";
    throw new ApiError((data?.error ?? "Something went wrong. Try again.") + detail, res.status);
  }
  return data as T;
}
