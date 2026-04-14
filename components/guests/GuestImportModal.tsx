"use client";
import { useState, useRef } from "react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import { fetchJson } from "@/lib/fetchJson";
import type { ImportResult } from "@/types";

interface Props { eventId: string; open: boolean; onClose: () => void }

type Tab = "csv" | "sheets";

// ── Simple CSV / TSV parser ───────────────────────────────────────────────────
function parseCSV(text: string): string[][] {
  // Detect delimiter
  const firstLine = text.split("\n")[0] ?? "";
  const delim = firstLine.includes("\t") ? "\t" : firstLine.includes(";") ? ";" : ",";
  return text
    .split(/\r?\n/)
    .map(line => line.split(delim).map(c => c.trim().replace(/^"|"$/g, "").trim()))
    .filter(row => row.some(c => c));
}

interface ParsedRow { name: string; phone: string; externalId?: string }

function autoMap(rows: string[][]): ParsedRow[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.toLowerCase().replace(/\s+/g, ""));
  const nameIdx  = headers.findIndex(h => h.includes("name") || h === "fullname" || h === "guest");
  const phoneIdx = headers.findIndex(h => h.includes("phone") || h.includes("mobile") || h.includes("contact") || h.includes("number"));
  const idIdx    = headers.findIndex(h => h === "id" || h.includes("externalid") || h === "guestid");

  if (nameIdx === -1 || phoneIdx === -1) return [];

  return rows.slice(1)
    .map(row => ({
      name:       row[nameIdx]?.trim() ?? "",
      phone:      row[phoneIdx]?.trim() ?? "",
      externalId: idIdx >= 0 ? row[idIdx]?.trim() : undefined,
    }))
    .filter(r => r.name && r.phone);
}

// ── CSV Import Tab ────────────────────────────────────────────────────────────
function CSVTab({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const [rows,      setRows]      = useState<ParsedRow[]>([]);
  const [cardType,  setCardType]  = useState("SINGLE");
  const [maxEntry,  setMaxEntry]  = useState(1);
  const [importing, setImporting] = useState(false);
  const [fileName,  setFileName]  = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const parsed = parseCSV(text);
      const mapped = autoMap(parsed);
      if (!mapped.length) {
        toast.error("Could not find Name and Phone columns. Check your file has headers.");
        return;
      }
      setRows(mapped);
      toast.success(`Found ${mapped.length} guests — review below`);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (!rows.length) return;
    setImporting(true);
    let imported = 0, failed = 0;
    for (const row of rows) {
      const maxEntryMap: Record<string, number> = { SINGLE: 1, DOUBLE: 2, SPECIAL: maxEntry };
      const res = await fetchJson(`/api/guests/${eventId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: row.name, phone: row.phone, externalId: row.externalId,
          cardType, maxEntry: maxEntryMap[cardType] ?? 1,
        }),
      });
      if (res.ok) imported++; else failed++;
    }
    setImporting(false);
    toast.success(`Imported ${imported} guests${failed ? ` · ${failed} failed` : ""}`);
    onClose();
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        className="border-2 border-dashed border-slate-200 hover:border-primary-300 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50 hover:bg-primary-50"
      >
        <svg className="w-10 h-10 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        {fileName
          ? <p className="text-sm font-semibold text-primary-700">{fileName}</p>
          : <>
              <p className="text-sm font-semibold text-slate-700">Drop your CSV file here</p>
              <p className="text-xs text-slate-400 mt-1">or click to browse · CSV, TSV supported</p>
            </>
        }
      </div>
      <input ref={fileRef} type="file" accept=".csv,.tsv,.txt" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />

      {/* Column hint */}
      <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
        <p className="text-xs font-semibold text-amber-700 mb-1">Expected columns (auto-detected):</p>
        <p className="text-xs text-amber-600 font-mono">Name · Phone · ID (optional)</p>
        <p className="text-xs text-amber-500 mt-1">First row must be the header row.</p>
      </div>

      {/* Card type */}
      <div className="flex gap-3">
        <div className="flex-1">
          <Select label="Card Type for all guests" value={cardType}
            onChange={e => setCardType(e.target.value)}
            options={[
              { label: "Single — 1 entry",  value: "SINGLE" },
              { label: "Double — 2 entries", value: "DOUBLE" },
              { label: "Special — custom",   value: "SPECIAL" },
            ]}
          />
        </div>
        {cardType === "SPECIAL" && (
          <Input label="Max Entries" type="number" min={1} value={maxEntry}
            onChange={e => setMaxEntry(Number(e.target.value))} className="w-28" />
        )}
      </div>

      {/* Preview */}
      {rows.length > 0 && (
        <div className="rounded-xl bg-white border border-slate-100 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-600">{rows.length} guests ready to import</p>
          </div>
          <div className="max-h-40 overflow-y-auto divide-y divide-slate-50">
            {rows.slice(0, 20).map((r, i) => (
              <div key={i} className="px-4 py-2 flex items-center gap-3">
                <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-slate-800 flex-1">{r.name}</span>
                <span className="text-xs text-slate-400">{r.phone}</span>
              </div>
            ))}
            {rows.length > 20 && (
              <p className="px-4 py-2 text-xs text-slate-400">…and {rows.length - 20} more</p>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        <Button size="sm" loading={importing} disabled={!rows.length} onClick={handleImport}>
          Import {rows.length > 0 ? `${rows.length} Guests` : ""}
        </Button>
      </div>
    </div>
  );
}

// ── Google Sheets Tab ─────────────────────────────────────────────────────────
function SheetsTab({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const [sheetUrl,  setSheetUrl]  = useState("");
  const [cardType,  setCardType]  = useState("SINGLE");
  const [maxEntry,  setMaxEntry]  = useState(1);
  const [preview,   setPreview]   = useState<{ name: string; phone: string }[]>([]);
  const [counts,    setCounts]    = useState<{ imported: number; skipped: number } | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [previewed, setPreviewed] = useState(false);

  async function handlePreview() {
    if (!sheetUrl.trim()) { toast.error("Enter a Google Sheets URL"); return; }
    setLoading(true);
    try {
      const res  = await fetch(`/api/guests/${eventId}/import`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheetUrl, cardType, maxEntry, dryRun: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPreview(data.preview ?? []);
      setCounts({ imported: data.imported, skipped: data.skipped });
      setPreviewed(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    setLoading(true);
    try {
      const res  = await fetch(`/api/guests/${eventId}/import`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheetUrl, cardType, maxEntry }),
      });
      const data: ImportResult = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error ?? "Import failed");
      toast.success(`Imported ${data.imported} guests · ${data.skipped} skipped`);
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Input
        label="Google Sheets URL"
        placeholder="https://docs.google.com/spreadsheets/d/…"
        value={sheetUrl}
        onChange={e => { setSheetUrl(e.target.value); setPreviewed(false); }}
        hint="Sheet must be shared with the service account · Columns: Name, Phone (required)"
      />
      <div className="flex gap-3">
        <div className="flex-1">
          <Select label="Card Type" value={cardType}
            onChange={e => setCardType(e.target.value)}
            options={[
              { label: "Single — 1 entry",  value: "SINGLE" },
              { label: "Double — 2 entries", value: "DOUBLE" },
              { label: "Special — custom",   value: "SPECIAL" },
            ]}
          />
        </div>
        {cardType === "SPECIAL" && (
          <Input label="Max Entries" type="number" min={1} value={maxEntry}
            onChange={e => setMaxEntry(Number(e.target.value))} className="w-28" />
        )}
      </div>

      {previewed && (
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-500">Preview</p>
            <div className="flex gap-2">
              <span className="text-xs bg-primary-50 text-primary-600 rounded-full px-2 py-0.5">{counts?.imported} new</span>
              {(counts?.skipped ?? 0) > 0 && (
                <span className="text-xs bg-slate-100 text-slate-500 rounded-full px-2 py-0.5">{counts?.skipped} skipped</span>
              )}
            </div>
          </div>
          {preview.length > 0
            ? preview.slice(0, 5).map((r, i) => (
                <div key={i} className="flex items-center gap-3 text-xs text-slate-600 mb-1">
                  <span className="w-4 h-4 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-bold text-[10px]">{i+1}</span>
                  <span className="font-medium">{r.name}</span>
                  <span className="text-slate-400">{r.phone}</span>
                </div>
              ))
            : <p className="text-xs text-slate-400">All guests already imported.</p>
          }
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
        {!previewed
          ? <Button size="sm" loading={loading} onClick={handlePreview}>Preview</Button>
          : <Button size="sm" loading={loading} onClick={handleImport}>Confirm Import</Button>
        }
      </div>
    </div>
  );
}

// ── Main Modal ────────────────────────────────────────────────────────────────
export default function GuestImportModal({ eventId, open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("csv");

  return (
    <Modal open={open} onClose={onClose} title="Import Guests" size="lg">
      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl mb-5">
        {([["csv", "Upload CSV File"], ["sheets", "Google Sheets URL"]] as [Tab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 text-sm font-medium py-2 rounded-lg transition-all ${
              tab === t ? "bg-white shadow-sm text-slate-900" : "text-slate-500 hover:text-slate-700"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "csv"
        ? <CSVTab    eventId={eventId} onClose={onClose} />
        : <SheetsTab eventId={eventId} onClose={onClose} />
      }
    </Modal>
  );
}
