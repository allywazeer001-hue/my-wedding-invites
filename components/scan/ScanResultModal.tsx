"use client";
import { useState, useEffect, useCallback } from "react";
import type { Guest, GuestStatus } from "@/types";

interface Props {
  guest:          Guest | null;
  requiresChoice: boolean;
  newStatus?:     GuestStatus;
  error?:         string;
  onChoice:       (action: "SCAN_ONE" | "SCAN_ALL", customCount?: number) => void;
  onReset:        () => void;
}

/* ── Animated checkmark ──────────────────────────────────────────────────── */
function CheckIcon() {
  return (
    <svg viewBox="0 0 80 80" fill="none" className="w-full h-full" aria-hidden>
      {/* Pulse ring */}
      <circle cx="40" cy="40" r="38" stroke="#86efac" strokeWidth="4" className="pulse-ring opacity-0" />
      {/* Circle */}
      <circle cx="40" cy="40" r="32" stroke="#22c55e" strokeWidth="4.5"
        strokeLinecap="round" className="circle-draw" />
      {/* Tick */}
      <path d="M22 42l12 12 24-28" stroke="#22c55e" strokeWidth="5"
        strokeLinecap="round" strokeLinejoin="round" className="check-draw" />
    </svg>
  );
}

/* ── Animated cross ──────────────────────────────────────────────────────── */
function CrossIcon() {
  return (
    <svg viewBox="0 0 80 80" fill="none" className="w-full h-full" aria-hidden>
      <circle cx="40" cy="40" r="38" stroke="#fca5a5" strokeWidth="4" className="pulse-ring opacity-0" />
      <circle cx="40" cy="40" r="32" stroke="#ef4444" strokeWidth="4.5"
        strokeLinecap="round" className="circle-draw" />
      <path d="M26 26l28 28" stroke="#ef4444" strokeWidth="5"
        strokeLinecap="round" className="x-draw-1" />
      <path d="M54 26L26 54" stroke="#ef4444" strokeWidth="5"
        strokeLinecap="round" className="x-draw-2" />
    </svg>
  );
}

/* ── Animated question / choice ──────────────────────────────────────────── */
function ChoiceIcon() {
  return (
    <svg viewBox="0 0 80 80" fill="none" className="w-full h-full" aria-hidden>
      <circle cx="40" cy="40" r="32" stroke="#6366f1" strokeWidth="4.5"
        strokeLinecap="round" className="circle-draw" />
      <path d="M40 54v2" stroke="#6366f1" strokeWidth="5" strokeLinecap="round" className="check-draw" />
      <path d="M33 32a7 7 0 0114 0c0 5-7 7-7 12" stroke="#6366f1" strokeWidth="4.5"
        strokeLinecap="round" strokeLinejoin="round" className="check-draw" />
    </svg>
  );
}

/* ── Partial / amber ─────────────────────────────────────────────────────── */
function PartialIcon() {
  return (
    <svg viewBox="0 0 80 80" fill="none" className="w-full h-full" aria-hidden>
      <circle cx="40" cy="40" r="32" stroke="#f59e0b" strokeWidth="4.5"
        strokeLinecap="round" className="circle-draw" />
      <path d="M40 24v18" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" className="check-draw" />
      <circle cx="40" cy="52" r="2.5" fill="#f59e0b" className="check-draw" />
    </svg>
  );
}

/* ── Entry dots ──────────────────────────────────────────────────────────── */
function EntryDots({ current, max }: { current: number; max: number }) {
  const dots = Math.min(max, 8);
  return (
    <div className="flex items-center gap-1.5 justify-center flex-wrap">
      {Array.from({ length: dots }).map((_, i) => (
        <div key={i} className={`w-3 h-3 rounded-full transition-all ${
          i < current ? "bg-emerald-400 scale-110" : "bg-slate-200"
        }`} />
      ))}
      {max > 8 && <span className="text-xs text-slate-400 ml-1">+{max - 8} more</span>}
    </div>
  );
}

export default function ScanResultModal({ guest, requiresChoice, newStatus, error, onChoice, onReset }: Props) {
  const [countdown,   setCountdown]   = useState(0);
  const [customCount, setCustomCount] = useState(1);
  const [showCustom,  setShowCustom]  = useState(false);
  const [key,         setKey]         = useState(0); // forces re-mount for animation replay

  // Determine what to show
  const show = !!(guest || error);

  // Reset custom state when new result comes in
  useEffect(() => {
    if (show) {
      setKey(k => k + 1);
      setShowCustom(false);
      setCustomCount(1);
    }
  }, [show, guest?.id, error]);

  // Auto-dismiss countdown for definitive results
  const startCountdown = useCallback(() => {
    setCountdown(4);
  }, []);

  useEffect(() => {
    if (!guest || requiresChoice || error) return;
    startCountdown();
  }, [guest, requiresChoice, error, startCountdown]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => {
      setCountdown(c => {
        if (c <= 1) { onReset(); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [countdown, onReset]);

  if (!show) return null;

  /* ── Which card are we showing? ── */
  const isError     = !!error && !guest;
  const isAlreadyUsed = !!error && !!guest; // 409 error but guest data present
  const isChoice    = !error && requiresChoice;
  const isSuccess   = !error && !requiresChoice && !!newStatus;
  const isPartial   = newStatus === "PARTIALLY_USED";
  const isSpecial   = guest?.cardType === "SPECIAL";

  const bgColor =
    isError || isAlreadyUsed ? "from-red-50 to-white" :
    isChoice                 ? "from-indigo-50 to-white" :
    isPartial                ? "from-amber-50 to-white" :
    "from-emerald-50 to-white";

  const borderColor =
    isError || isAlreadyUsed ? "border-red-100" :
    isChoice                 ? "border-indigo-100" :
    isPartial                ? "border-amber-100" :
    "border-emerald-100";

  return (
    <div key={key} className="fixed inset-0 z-50 flex items-center justify-center p-4 scan-bg-in"
      style={{ background: "rgba(15,23,42,0.6)", backdropFilter: "blur(6px)" }}
    >
      {/* Tap outside to dismiss */}
      <div className="absolute inset-0" onClick={() => { if (!requiresChoice) onReset(); }} />

      <div className={`relative w-full max-w-xs rounded-3xl border ${borderColor} bg-gradient-to-b ${bgColor} shadow-2xl overflow-hidden scan-card-in`}>

        {/* Top color bar */}
        <div className={`h-1 w-full ${
          isError || isAlreadyUsed ? "bg-red-400" :
          isChoice                 ? "bg-indigo-400" :
          isPartial                ? "bg-amber-400" :
          "bg-emerald-400"
        }`} />

        <div className="px-6 py-8 text-center">

          {/* ── Big animated icon ── */}
          <div className="w-24 h-24 mx-auto mb-5">
            {isError || isAlreadyUsed ? <CrossIcon />  :
             isChoice                 ? <ChoiceIcon /> :
             isPartial                ? <PartialIcon />:
             <CheckIcon />}
          </div>

          {/* ── Guest name ── */}
          {guest ? (
            <p className="text-2xl font-bold text-slate-900 leading-tight mb-1">
              {guest.name}
            </p>
          ) : (
            <p className="text-xl font-bold text-red-600 mb-1">Entry Denied</p>
          )}

          {/* ── Card type badge ── */}
          {guest && (
            <span className={`inline-block text-xs font-semibold px-3 py-0.5 rounded-full mb-4 ${
              guest.cardType === "SINGLE"  ? "bg-slate-100 text-slate-600" :
              guest.cardType === "DOUBLE"  ? "bg-sky-100 text-sky-700"     :
              "bg-violet-100 text-violet-700"
            }`}>
              {guest.cardType}{guest.cardType === "SPECIAL" ? ` · ${guest.maxEntry} entries` : ""}
            </span>
          )}

          {/* ── Entry dots ── */}
          {guest && (
            <div className="mb-5 count-pop">
              <EntryDots
                current={isSuccess ? (newStatus === "FULLY_USED" ? guest.maxEntry : guest.currentEntry) : guest.currentEntry}
                max={guest.maxEntry}
              />
              <p className="text-xs text-slate-400 mt-2">
                {isSuccess
                  ? `${newStatus === "FULLY_USED" ? guest.maxEntry : guest.currentEntry} / ${guest.maxEntry} entries used`
                  : `${guest.currentEntry} / ${guest.maxEntry} entries used`
                }
              </p>
            </div>
          )}

          {/* ── Status label ── */}
          {(isSuccess) && (
            <p className={`text-sm font-semibold mb-5 ${
              newStatus === "FULLY_USED" ? "text-emerald-600" : "text-amber-600"
            }`}>
              {newStatus === "FULLY_USED" ? "✓ Entry confirmed — all used" : "✓ Entry confirmed — partially used"}
            </p>
          )}

          {/* ── Error message ── */}
          {isError && (
            <p className="text-sm text-red-500 mb-5">{error}</p>
          )}
          {isAlreadyUsed && (
            <p className="text-sm text-red-500 mb-5">
              All {guest?.maxEntry} entries already used
            </p>
          )}

          {/* ── Choice buttons ── */}
          {isChoice && (
            <div className="space-y-2.5 mt-2">
              <p className="text-sm text-slate-500 mb-3">
                This is a <strong>{guest?.cardType}</strong> card with {guest?.maxEntry} entries.
                How many are entering now?
              </p>

              <button onClick={() => onChoice("SCAN_ONE")}
                className="w-full rounded-2xl bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white font-semibold py-3.5 text-sm transition-colors shadow-sm">
                Scan 1 Entry
              </button>

              <button onClick={() => onChoice("SCAN_ALL")}
                className="w-full rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-3.5 text-sm transition-colors">
                Use All Remaining ({(guest?.maxEntry ?? 0) - (guest?.currentEntry ?? 0)})
              </button>

              {isSpecial && (
                <>
                  {!showCustom ? (
                    <button onClick={() => setShowCustom(true)}
                      className="w-full rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 font-medium py-3 text-sm transition-colors">
                      Custom Number…
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="number" min={1}
                        max={(guest?.maxEntry ?? 1) - (guest?.currentEntry ?? 0)}
                        value={customCount}
                        onChange={e => setCustomCount(Math.max(1, Math.min(
                          Number(e.target.value),
                          (guest?.maxEntry ?? 1) - (guest?.currentEntry ?? 0)
                        )))}
                        className="flex-1 rounded-xl border border-slate-200 text-center text-lg font-bold py-3 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                      <button onClick={() => onChoice("SCAN_ONE", customCount)}
                        className="flex-1 rounded-xl bg-violet-500 hover:bg-violet-600 text-white font-semibold py-3 text-sm transition-colors">
                        Confirm {customCount}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── Dismiss / next scan button ── */}
          {!isChoice && (
            <button
              onClick={onReset}
              className="w-full mt-2 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold py-3.5 text-sm transition-colors"
            >
              {countdown > 0 ? `Next Scan (${countdown}s)` : "Scan Next"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
