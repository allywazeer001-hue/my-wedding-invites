/**
 * Safe fetch wrapper that always returns parsed JSON.
 * Prevents "Unexpected end of JSON input" when the server returns
 * an empty 500 response (e.g. uncaught Firebase error).
 */
export async function fetchJson<T = unknown>(
  input: RequestInfo,
  init?: RequestInit
): Promise<{ data: T; ok: true } | { data: null; ok: false; error: string; status: number }> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (err: unknown) {
    return { data: null, ok: false, error: err instanceof Error ? err.message : "Network error", status: 0 };
  }

  let data: T;
  try {
    data = await res.json();
  } catch {
    return {
      data: null,
      ok: false,
      error: `Server error (${res.status}) — check Firebase credentials in .env.local`,
      status: res.status,
    };
  }

  if (!res.ok) {
    const errMsg = (data as { error?: string })?.error ?? `HTTP ${res.status}`;
    return { data: null, ok: false, error: errMsg, status: res.status };
  }

  return { data, ok: true };
}
