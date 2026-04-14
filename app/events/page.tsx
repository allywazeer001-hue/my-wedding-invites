"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { fetchJson } from "@/lib/fetchJson";
import type { Event } from "@/types";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

export default function EventsPage() {
  const [events,  setEvents]  = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetchJson<Event[]>("/api/events");
    if (res.ok) setEvents(res.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  async function handleDelete(ev: Event, e: React.MouseEvent) {
    e.preventDefault();
    if (!confirm(`Delete "${ev.name}"?`)) return;
    const res = await fetchJson(`/api/events/${ev.id}`, { method: "DELETE" });
    if (!res.ok) { toast.error(res.error); return; }
    toast.success("Event deleted");
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Events</h1>
          <p className="text-sm text-slate-400 mt-0.5">{events.length} total</p>
        </div>
        <Link href="/events/new">
          <Button size="sm">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Event
          </Button>
        </Link>
      </div>

      {loading && <div className="flex justify-center py-16"><Spinner size={6} /></div>}

      {!loading && events.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <p className="text-sm text-slate-500">No events yet.</p>
          <Link href="/events/new" className="mt-3 inline-block">
            <Button size="sm">Create First Event</Button>
          </Link>
        </div>
      )}

      {events.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-card overflow-hidden">
          {events.map((ev, i) => (
            <Link key={ev.id} href={`/events/${ev.id}`}>
              <div className={`flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                i < events.length - 1 ? "border-b border-slate-100" : ""
              }`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <svg className="w-3.5 h-3.5 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{ev.name}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(ev.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      {" · "}{ev.organizer}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                  <button
                    onClick={e => handleDelete(ev, e)}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-red-400 hover:bg-red-50 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                  <svg className="w-4 h-4 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
