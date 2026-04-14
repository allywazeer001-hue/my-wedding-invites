"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import CardTemplateEditor from "@/components/cards/CardTemplateEditor";
import CardDownloadButton from "@/components/cards/CardDownloadButton";
import { usePolling } from "@/hooks/usePolling";
import { fetchJson } from "@/lib/fetchJson";
import type { CardTemplate, Guest } from "@/types";

export default function CardsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [templates,  setTemplates]  = useState<CardTemplate[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [selectedT,  setSelectedT]  = useState<CardTemplate | null>(null);
  const [newMode,    setNewMode]    = useState(false);
  const [generating,   setGenerating]   = useState(false);
  const [previewGuest, setPreviewGuest] = useState<Guest | null>(null);

  const { data: guests } = usePolling<Guest>(`/api/guests/${eventId}`, 8000);
  const selectedRef = useRef<CardTemplate | null>(null);
  selectedRef.current = selectedT;

  const loadTemplates = async () => {
    const res = await fetchJson<CardTemplate[]>(`/api/cards/${eventId}`);
    if (!res.ok) return;
    const ts = res.data.map(t => ({
      ...t,
      elements: typeof t.elements === "string" ? JSON.parse(t.elements as unknown as string || "[]") : (t.elements ?? []),
    }));
    setTemplates(ts);
    if (ts.length && !selectedRef.current) setSelectedT(ts[0]);
    return ts;
  };

  useEffect(() => {
    loadTemplates().finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  useEffect(() => {
    if (guests.length && !previewGuest) setPreviewGuest(guests[0]);
  }, [guests, previewGuest]);

  async function handleDeleteTemplate(id: string) {
    if (!confirm("Delete this template?")) return;
    await fetchJson(`/api/cards/${eventId}?templateId=${id}`, { method: "DELETE" });
    toast.success("Template deleted");
    setSelectedT(null); setNewMode(false);
    await loadTemplates();
  }

  async function handleBulkGenerate() {
    if (!selectedT) return;
    const missing = guests.filter(g => !g.cardUrl);
    if (!missing.length) { toast.success("All cards already generated"); return; }
    setGenerating(true);
    let done = 0;
    for (const guest of missing) {
      try {
        const { generateCardBlob } = await import("@/lib/cardRenderer");
        const { uploadBlobToImgbb } = await import("@/lib/imgbb");
        const blob = await generateCardBlob(guest, selectedT);
        const url  = await uploadBlobToImgbb(blob);
        await fetchJson(`/api/guests/${eventId}/card-url`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ guestId: guest.id, cardUrl: url }),
        });
        done++;
      } catch (err) {
        console.error(`Card failed for ${guest.name}:`, err);
      }
    }
    setGenerating(false);
    toast.success(`Generated ${done} / ${missing.length} cards`);
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size={6} /></div>;

  const withCards    = guests.filter(g => g.cardUrl).length;
  const withoutCards = guests.filter(g => !g.cardUrl).length;

  return (
    <div className="space-y-5">
      <Link href={`/events/${eventId}`} className="text-xs text-slate-400 hover:text-slate-600 inline-flex items-center gap-1">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Event
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Card Templates</h1>
          <p className="text-sm text-slate-400 mt-0.5">{withCards}/{guests.length} cards generated</p>
        </div>
        <div className="flex gap-2">
          {selectedT && withoutCards > 0 && (
            <Button variant="secondary" size="sm" loading={generating} onClick={handleBulkGenerate}>
              Generate All ({withoutCards})
            </Button>
          )}
          <Button size="sm" onClick={() => { setNewMode(true); setSelectedT(null); }}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Template
          </Button>
        </div>
      </div>

      {templates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {templates.map(t => (
            <div key={t.id} onClick={() => { setSelectedT(t); setNewMode(false); }}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 cursor-pointer transition-all text-sm ${
                selectedT?.id === t.id
                  ? "border-primary-200 bg-primary-50 text-primary-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              <span className="font-medium">{t.label}</span>
              <span className="text-xs opacity-60">{t.cardType}</span>
              <button onClick={e => { e.stopPropagation(); handleDeleteTemplate(t.id); }}
                className="ml-1 opacity-40 hover:opacity-100 text-red-500 transition-opacity">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {(newMode || selectedT || !templates.length) && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm font-semibold text-slate-700">
              {newMode ? "New Template" : selectedT ? selectedT.label : "Create Your First Template"}
            </p>
            {guests.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Preview as:</label>
                <select
                  className="text-xs rounded-lg border border-slate-200 px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  value={previewGuest?.id ?? ""}
                  onChange={e => setPreviewGuest(guests.find(g => g.id === e.target.value) ?? null)}
                >
                  <option value="">— No preview —</option>
                  {guests.map(g => <option key={g.id} value={g.id}>{g.name} ({g.cardType})</option>)}
                </select>
              </div>
            )}
          </div>
          <CardTemplateEditor
            key={selectedT?.id ?? "new"}
            eventId={eventId}
            templateId={selectedT?.id}
            initialBg={selectedT?.backgroundUrl}
            initialEls={selectedT?.elements}
            previewGuest={previewGuest}
            onSaved={async (id) => {
              setNewMode(false);
              const ts = await loadTemplates();
              if (ts) setSelectedT(ts.find(t => t.id === id) ?? null);
            }}
          />
        </div>
      )}

      {selectedT && guests.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">Guest Cards</p>
            <p className="text-xs text-slate-400">{withCards} ready · {withoutCards} pending</p>
          </div>
          <div className="divide-y divide-slate-50">
            {guests.map(g => (
              <div key={g.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{g.name}</p>
                  <p className="text-xs text-slate-400">{g.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  {g.cardUrl && <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">Ready</span>}
                  <CardDownloadButton guest={g} template={selectedT} onCardUploaded={() => {}} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
