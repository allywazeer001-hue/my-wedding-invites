"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { fetchJson } from "@/lib/fetchJson";
import { usePolling } from "@/hooks/usePolling";
import type { Guest, MessageTemplate, SendJobRecord } from "@/types";

interface Props { eventId: string; guestCount: number; open: boolean; onClose: () => void }

export default function BulkSendModal({ eventId, guestCount, open, onClose }: Props) {
  const [templates,   setTemplates]   = useState<MessageTemplate[]>([]);
  const [templateId,  setTemplateId]  = useState("");
  const [channel,     setChannel]     = useState<"sms" | "whatsapp">("whatsapp");
  const [attachCard,  setAttachCard]  = useState(true);
  const [sending,     setSending]     = useState(false);
  const [jobId,       setJobId]       = useState<string | null>(null);
  const [guests,      setGuests]      = useState<Guest[]>([]);
  const [selected,    setSelected]    = useState<Set<string>>(new Set());
  const [selectMode,  setSelectMode]  = useState<"all" | "custom">("all");
  const [msgPreview,  setMsgPreview]  = useState("");
  const [step,        setStep]        = useState<"compose" | "select" | "sending" | "campaign">("compose");
  const [sentSet,     setSentSet]     = useState<Set<string>>(new Set());

  const { data: jobs } = usePolling<SendJobRecord>(jobId ? "/api/messages/jobs" : null, 2000);
  const activeJob = jobs.find(j => j.id === jobId) ?? null;

  const selectedTemplate = templates.find(t => t.id === templateId);
  const sentCount = sentSet.size;

  const buildMsg = (g: Guest) =>
    (selectedTemplate?.body ?? "You are invited!")
      .replace(/\{\{Name\}\}/g, g.name)
      .replace(/\{\{CardType\}\}/g, g.cardType)
      .replace(/\{\{EventName\}\}/g, "Your Event")
      .replace(/\{\{Date\}\}/g, new Date().toLocaleDateString("en-GB"));

  useEffect(() => {
    if (!open) { setStep("compose"); setJobId(null); return; }
    fetchJson<MessageTemplate[]>("/api/messages/templates").then(r => { if (r.ok) setTemplates(r.data); });
    fetchJson<Guest[]>(`/api/guests/${eventId}`).then(r => { if (r.ok) { setGuests(r.data); setSelected(new Set(r.data.map(g => g.id))); } });
  }, [open, eventId]);

  // Build message preview with first guest's data
  useEffect(() => {
    if (!selectedTemplate || !guests.length) { setMsgPreview(""); return; }
    const g = guests[0];
    setMsgPreview(
      selectedTemplate.body
        .replace(/\{\{Name\}\}/g, g.name)
        .replace(/\{\{CardType\}\}/g, g.cardType)
        .replace(/\{\{EventName\}\}/g, "Your Event")
        .replace(/\{\{Date\}\}/g, new Date().toLocaleDateString("en-GB"))
    );
  }, [selectedTemplate, guests]);

  function toggleGuest(id: string) {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  const targetGuests = selectMode === "all" ? guests : guests.filter(g => selected.has(g.id));

  async function handleSend() {
    if (!templateId) { toast.error("Select a message template"); return; }
    if (!targetGuests.length) { toast.error("No guests selected"); return; }

    if (channel === "whatsapp" && !process.env.NEXT_PUBLIC_HAS_WA_API) {
      setSentSet(new Set());
      setStep("campaign");
      return;
    }

    setSending(true);
    setStep("sending");

    const res = await fetchJson<{ jobId: string; total: number; message: string }>("/api/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId, templateId, channel, attachCard,
        guestIds: selectMode === "custom" ? Array.from(selected) : undefined,
      }),
    });
    setSending(false);
    if (!res.ok) { toast.error(res.error); setStep("compose"); return; }
    toast.success(`Sending to ${res.data.total} guests…`);
    setJobId(res.data.jobId);
  }

  const progress  = activeJob ? Math.round(((activeJob.sent + activeJob.failed) / Math.max(activeJob.totalGuests, 1)) * 100) : 0;
  const isDone    = activeJob?.status === "done" || activeJob?.status === "failed";

  return (
    <Modal open={open} onClose={onClose} title="Send Invitations" size="lg">
      <div className="space-y-4">

        {step === "compose" && (
          <>
            {/* Channel */}
            <div className="flex gap-2">
              {(["whatsapp","sms"] as const).map(ch => (
                <button key={ch} onClick={() => setChannel(ch)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-medium transition-all ${
                    channel === ch
                      ? ch === "whatsapp" ? "bg-green-50 border-green-200 text-green-700" : "bg-blue-50 border-blue-200 text-blue-700"
                      : "border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}>
                  {ch === "whatsapp"
                    ? <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.119.553 4.107 1.52 5.836L.057 23.215a.5.5 0 00.636.607l5.5-1.436A11.95 11.95 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22a9.95 9.95 0 01-5.07-1.382l-.362-.214-3.762.983.998-3.648-.235-.374A9.96 9.96 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                      </svg>
                    : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                  }
                  {ch === "whatsapp" ? "WhatsApp" : "SMS"}
                </button>
              ))}
            </div>

            {/* Template */}
            <Select label="Message Template" value={templateId}
              onChange={e => setTemplateId(e.target.value)}
              options={[
                { label: "— Select a template —", value: "" },
                ...templates.map(t => ({ label: t.name, value: t.id })),
              ]}
            />

            {/* Preview */}
            {msgPreview && (
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Message preview (for {guests[0]?.name})</p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{msgPreview}</p>
                <p className="text-[10px] text-slate-400 mt-2">Dynamic fields: {"{{Name}} {{CardType}} {{EventName}} {{Date}}"}</p>
              </div>
            )}

            {/* Card attachment (WhatsApp) */}
            {channel === "whatsapp" && (
              <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-xl bg-green-50 border border-green-100">
                <input type="checkbox" checked={attachCard} onChange={e => setAttachCard(e.target.checked)}
                  className="accent-green-500 w-4 h-4" />
                <div>
                  <p className="text-sm text-slate-700 font-medium">Attach personalised invitation card</p>
                  <p className="text-xs text-slate-400">Sends each guest&apos;s card image (generate cards first)</p>
                </div>
              </label>
            )}

            {/* Recipients */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Recipients</p>
              <div className="flex gap-2">
                <button onClick={() => setSelectMode("all")}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                    selectMode === "all" ? "bg-primary-50 border-primary-200 text-primary-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                  All Guests ({guestCount})
                </button>
                <button onClick={() => { setSelectMode("custom"); setStep("select"); }}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                    selectMode === "custom" ? "bg-primary-50 border-primary-200 text-primary-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}>
                  Select Guests {selectMode === "custom" ? `(${selected.size})` : ""}
                </button>
              </div>
            </div>

            {/* Send CTA */}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
              <Button size="sm" loading={sending}
                disabled={!templateId || !targetGuests.length}
                onClick={handleSend}>
                {channel === "whatsapp" ? "Open WhatsApp" : "Send"} to {targetGuests.length} Guest{targetGuests.length !== 1 ? "s" : ""}
              </Button>
            </div>
          </>
        )}

        {step === "select" && (
          <>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-slate-700">Select Guests</p>
              <div className="flex gap-2">
                <button onClick={() => setSelected(new Set(guests.map(g => g.id)))}
                  className="text-xs text-primary-600 hover:text-primary-800 font-medium">Select all</button>
                <span className="text-slate-300">·</span>
                <button onClick={() => setSelected(new Set())}
                  className="text-xs text-slate-500 hover:text-slate-700 font-medium">Clear</button>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-50 rounded-xl border border-slate-100">
              {guests.map(g => (
                <label key={g.id} className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={selected.has(g.id)} onChange={() => toggleGuest(g.id)}
                    className="accent-primary-500 w-4 h-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{g.name}</p>
                    <p className="text-xs text-slate-400">{g.phone}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                    g.cardType === "SINGLE" ? "bg-slate-100 text-slate-600" :
                    g.cardType === "DOUBLE" ? "bg-sky-100 text-sky-700" : "bg-violet-100 text-violet-700"}`}>
                    {g.cardType}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setStep("compose")}>
                Done ({selected.size} selected)
              </Button>
            </div>
          </>
        )}

        {step === "sending" && activeJob && (
          <div className="space-y-4 py-2">
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">
                {isDone ? (activeJob.status === "done" ? "All Sent!" : "Sending Failed") : "Sending…"}
              </p>
              <p className="text-sm text-slate-500 mt-1">{activeJob.sent} sent · {activeJob.failed} failed</p>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${
                isDone && activeJob.failed > 0 ? "bg-red-400" : "bg-primary-500"}`}
                style={{ width: `${progress}%` }} />
            </div>
            {isDone && (
              <div className="flex justify-end">
                <Button size="sm" onClick={onClose}>Close</Button>
              </div>
            )}
          </div>
        )}

        {step === "campaign" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900 text-sm">WhatsApp Campaign</p>
                <p className="text-xs text-slate-400">{targetGuests.length} personalised messages ready</p>
              </div>
              <span className="text-xs bg-green-100 text-green-700 font-medium px-2 py-1 rounded-full">
                {sentCount} / {targetGuests.length} sent
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {targetGuests.map((g) => {
                const msg = buildMsg(g);
                const phone = g.phone.replace(/\D/g, "");
                const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
                const isSent = sentSet.has(g.id);
                return (
                  <div key={g.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${isSent ? "bg-green-50 border-green-100" : "bg-white border-slate-100"}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{g.name}</p>
                      <p className="text-xs text-slate-400 truncate">{g.phone}</p>
                    </div>
                    {isSent ? (
                      <span className="text-xs text-green-600 font-semibold flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        Sent
                      </span>
                    ) : (
                      <a href={waLink} target="_blank" rel="noreferrer"
                        onClick={() => setSentSet(s => new Set([...Array.from(s), g.id]))}
                        className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors whitespace-nowrap">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/>
                        </svg>
                        Open
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-1">
              <button onClick={() => setStep("compose")} className="text-xs text-slate-400 hover:text-slate-600">← Back</button>
              <Button size="sm" onClick={onClose}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
