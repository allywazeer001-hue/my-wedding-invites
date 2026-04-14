"use client";
import { useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import ScanResultModal from "@/components/scan/ScanResultModal";
import Spinner from "@/components/ui/Spinner";
import { fetchJson } from "@/lib/fetchJson";
import type { Guest, GuestStatus, ScanAction, ScanResult } from "@/types";

const QRScanner = dynamic(() => import("@/components/scan/QRScanner"), {
  ssr:     false,
  loading: () => (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <Spinner size={7} />
      <p className="text-sm text-slate-400">Starting camera…</p>
    </div>
  ),
});

export default function ScanPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [scanning,   setScanning]   = useState(true);
  const [processing, setProcessing] = useState(false);
  const [guest,      setGuest]      = useState<Guest | null>(null);
  const [choice,     setChoice]     = useState(false);
  const [status,     setStatus]     = useState<GuestStatus | undefined>();
  const [error,      setError]      = useState("");
  const [scanCount,  setScanCount]  = useState(0);

  const resetScan = useCallback(() => {
    setGuest(null); setChoice(false); setStatus(undefined); setError(""); setScanning(true); setProcessing(false);
  }, []);

  const callScanAPI = useCallback(async (qrPayload: string, action: ScanAction | null = null, customCount?: number) => {
    setProcessing(true);
    const res = await fetchJson<ScanResult>("/api/scan", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ qrPayload, action, customCount }),
    });

    if (!res.ok) {
      // 409 = already used — still has guest data in body
      setError(res.error);
      setScanning(false);
      setProcessing(false);
      return;
    }

    const data = res.data;
    setGuest(data.guest);
    setChoice(!!data.requiresChoice);
    setStatus(data.newStatus);
    setScanning(false);
    setProcessing(false);
    if (!data.requiresChoice) setScanCount(c => c + 1);
  }, []);

  const handleScanSuccess = useCallback((decoded: string) => {
    if (!scanning || processing) return;
    setScanning(false);
    callScanAPI(decoded, null);
  }, [scanning, processing, callScanAPI]);

  const handleChoice = useCallback((action: ScanAction, customCount?: number) => {
    if (!guest) return;
    callScanAPI(guest.qrPayload, action, customCount);
    setChoice(false);
  }, [guest, callScanAPI]);

  return (
    <div className="max-w-sm mx-auto space-y-4">
      <Link href={`/events/${eventId}`} className="text-xs text-slate-400 hover:text-slate-600 inline-flex items-center gap-1">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Event
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">QR Scanner</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {scanCount > 0 ? `${scanCount} validated today` : "Point camera at a QR code"}
          </p>
        </div>
        {scanCount > 0 && (
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
            <span className="text-sm font-bold text-emerald-600">{scanCount}</span>
          </div>
        )}
      </div>

      {/* Scanner area */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-card overflow-hidden">
        {scanning && !processing && <QRScanner onScanSuccess={handleScanSuccess} />}
        {processing && (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <Spinner size={7} />
            <p className="text-sm text-slate-400 font-medium">Checking…</p>
          </div>
        )}
        {!scanning && !processing && !guest && !error && (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <Spinner size={7} />
          </div>
        )}
      </div>

      <p className="text-xs text-center text-slate-300">
        Uses device camera · Works offline for scanning
      </p>

      <ScanResultModal
        guest={guest}
        requiresChoice={choice}
        newStatus={status}
        error={error}
        onChoice={handleChoice}
        onReset={resetScan}
      />
    </div>
  );
}
