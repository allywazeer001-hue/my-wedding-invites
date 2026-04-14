"use client";
/**
 * Replaces Firestore real-time listeners.
 * Polls an API endpoint every `interval` ms and returns live data.
 */
import { useEffect, useRef, useState } from "react";
import { fetchJson } from "@/lib/fetchJson";

export function usePolling<T>(
  url: string | null,
  interval = 4000
): { data: T[]; loading: boolean; error: string } {
  const [data,    setData]    = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const urlRef = useRef(url);
  urlRef.current = url;

  useEffect(() => {
    if (!url) return;
    let cancelled = false;

    async function poll() {
      const res = await fetchJson<T[]>(urlRef.current!);
      if (cancelled) return;
      if (res.ok) { setData(res.data); setError(""); }
      else          setError(res.error);
      setLoading(false);
    }

    poll();
    const timer = setInterval(poll, interval);
    return () => { cancelled = true; clearInterval(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, interval]);

  return { data, loading, error };
}
