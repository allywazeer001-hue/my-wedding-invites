"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import { fetchJson } from "@/lib/fetchJson";
import type { Event } from "@/types";

const TABS = [
  {
    href: "guests", label: "Guests", desc: "Import & manage guests", color: "bg-violet-50 text-violet-500",
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>,
  },
  {
    href: "cards", label: "Card Design", desc: "Design & generate invite cards", color: "bg-sky-50 text-sky-500",
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>,
  },
  {
    href: "guests?send=1", label: "Send Invites", desc: "Bulk SMS & WhatsApp with cards", color: "bg-rose-50 text-rose-500",
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>,
  },
  {
    href: "scan", label: "Scan at Door", desc: "Validate QR codes at entry", color: "bg-emerald-50 text-emerald-500",
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
        d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
    </svg>,
  },
];

export default function EventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();
  const [event,    setEvent]    = useState<Event | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchJson<Event>(`/api/events/${eventId}`)
      .then((res) => {
        if (!res.ok) { setError(res.error); return; }
        setEvent(res.data);
      })
      .finally(() => setLoading(false));
  }, [eventId]);

  async function handleDelete() {
    if (!confirm(`Delete "${event?.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    const res = await fetchJson(`/api/events/${eventId}`, { method: "DELETE" });
    if (!res.ok) { toast.error(res.error); setDeleting(false); return; }
    toast.success("Event deleted");
    router.push("/events");
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size={6} /></div>;

  if (error) return (
    <div className="text-center py-20 max-w-md mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
        <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <h2 className="text-sm font-semibold text-slate-700 mb-2">Could not load event</h2>
      <p className="text-xs text-slate-400 mb-5 break-words">{error}</p>
      <div className="flex gap-2 justify-center">
        <Link href="/events"><Button variant="secondary" size="sm">Back to Events</Button></Link>
        <Button size="sm" onClick={() => { setError(""); setLoading(true); fetchJson<Event>(`/api/events/${eventId}`).then(r => { if (r.ok) setEvent(r.data); else setError(r.error); }).finally(() => setLoading(false)); }}>
          Retry
        </Button>
      </div>
    </div>
  );

  if (!event) return null;

  const isPast = new Date(event.date) < new Date();

  return (
    <div className="space-y-5">
      <Link href="/events" className="text-xs text-slate-400 hover:text-slate-600 inline-flex items-center gap-1">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        All Events
      </Link>

      {/* Event header */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-primary-50 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <h1 className="text-lg font-bold text-slate-900">{event.name}</h1>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  isPast ? "bg-slate-100 text-slate-400" : "bg-primary-50 text-primary-600"
                }`}>
                  {isPast ? "Past" : "Upcoming"}
                </span>
              </div>
              <p className="text-sm text-slate-500">
                {new Date(event.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Organised by {event.organizer}</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" loading={deleting} onClick={handleDelete}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </Button>
        </div>
      </div>

      {/* Tab cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {TABS.map(({ href, label, desc, color, icon }) => (
          <Link key={href} href={`/events/${eventId}/${href}`}>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-5 hover:shadow-card-md hover:border-slate-200 transition-all cursor-pointer group">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
                {icon}
              </div>
              <p className="font-semibold text-slate-900 text-sm">{label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
              <p className="text-xs text-primary-500 font-medium mt-3 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                Open
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
