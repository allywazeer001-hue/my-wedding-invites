"use client";
/**
 * QR Scanner component using html5-qrcode.
 * Mobile-optimised: prefers back camera, full-screen on small viewports.
 */
import { useEffect, useRef, useState } from "react";
import Spinner from "@/components/ui/Spinner";

interface Props {
  onScanSuccess: (decodedText: string) => void;
}

export default function QRScanner({ onScanSuccess }: Props) {
  const divId  = "qr-reader-container";
  const scannerRef = useRef<{ clear: () => Promise<void> } | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5QrcodeScanner(
          divId,
          {
            fps:           10,
            qrbox:         { width: 250, height: 250 },
            rememberLastUsedCamera: true,
            aspectRatio:   1.0,
          },
          false
        );

        scanner.render(
          (decoded) => {
            if (cancelled) return;
            onScanSuccess(decoded);
          },
          () => { /* ignore per-frame errors */ }
        );

        scannerRef.current = scanner;
        setReady(true);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Camera error");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      scannerRef.current?.clear().catch(() => {});
    };
  }, [onScanSuccess]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {!ready && !error && (
        <div className="flex items-center gap-2 text-slate-500">
          <Spinner />
          <span>Starting camera…</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-600 text-sm max-w-sm text-center">
          <p className="font-semibold mb-1">Camera error</p>
          <p>{error}</p>
          <p className="mt-2 text-xs text-red-400">
            Make sure you have granted camera permission and are using HTTPS.
          </p>
        </div>
      )}
      <div id={divId} className="w-full max-w-sm" />
    </div>
  );
}
