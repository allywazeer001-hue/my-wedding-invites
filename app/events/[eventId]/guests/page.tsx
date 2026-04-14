"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import GuestTable from "@/components/guests/GuestTable";
import GuestImportModal from "@/components/guests/GuestImportModal";
import BulkSendModal from "@/components/messages/BulkSendModal";
import { usePolling } from "@/hooks/usePolling";
import { fetchJson } from "@/lib/fetchJson";
import type { Guest } from "@/types";

export default function GuestsPage() {
  const { eventId }  = useParams<{ eventId: string }>();
  const searchParams = useSearchParams();
  const { data: guests } = usePolling<Guest>(`/api/guests/${eventId}`, 5000);
  const [importOpen, setImportOpen] = useState(false);
  const [sendOpen,   setSendOpen]   = useState(false);

  // Auto-open send modal when navigated via "Send Invites" tab
  useEffect(() => {
    if (searchParams.get("send") === "1") setSendOpen(true);
  }, [searchParams]);
  const [addOpen,    setAddOpen]    = useState(false);
  const [form,    setForm]    = useState({ name: "", phone: "", cardType: "SINGLE", maxEntry: 1 });
  const [saving,  setSaving]  = useState(false);

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJson(`/api/guests/${eventId}`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Guest added");
    setForm({ name: "", phone: "", cardType: "SINGLE", maxEntry: 1 });
    setAddOpen(false);
  }

  const unused  = guests.filter(g => g.status === "UNUSED").length;
  const partial = guests.filter(g => g.status === "PARTIALLY_USED").length;
  const full    = guests.filter(g => g.status === "FULLY_USED").length;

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
          <h1 className="text-xl font-bold text-slate-900">Guests</h1>
          <p className="text-sm text-slate-400 mt-0.5">{guests.length} total · updates every 5s</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setAddOpen(v => !v)}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import Sheets
          </Button>
          <Button size="sm" onClick={() => setSendOpen(true)}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            Send Messages
          </Button>
        </div>
      </div>

      {guests.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Unused",  value: unused,  color: "text-slate-500" },
            { label: "Partial", value: partial, color: "text-amber-600" },
            { label: "Used",    value: full,    color: "text-emerald-600" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-100 shadow-card px-4 py-3 text-center">
              <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-slate-400">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {addOpen && (
        <form onSubmit={handleAddGuest} className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 space-y-4">
          <p className="text-sm font-semibold text-slate-700">Add Guest</p>
          <div className="flex flex-wrap gap-3">
            <Input label="Name" placeholder="Full name" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required className="flex-1 min-w-36" />
            <Input label="Phone" placeholder="+1 555 0100" value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })} required className="flex-1 min-w-36" />
            <Select label="Card Type" value={form.cardType}
              onChange={e => setForm({ ...form, cardType: e.target.value })}
              options={[
                { label: "Single (1)",  value: "SINGLE" },
                { label: "Double (2)",  value: "DOUBLE" },
                { label: "Special",     value: "SPECIAL" },
              ]} />
            {form.cardType === "SPECIAL" && (
              <Input label="Max" type="number" min={1} value={form.maxEntry}
                onChange={e => setForm({ ...form, maxEntry: Number(e.target.value) })} className="w-20" />
            )}
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={saving}>Add</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}

      <GuestTable eventId={eventId} />
      <GuestImportModal eventId={eventId} open={importOpen} onClose={() => setImportOpen(false)} />
      <BulkSendModal eventId={eventId} guestCount={guests.length} open={sendOpen} onClose={() => setSendOpen(false)} />
    </div>
  );
}
