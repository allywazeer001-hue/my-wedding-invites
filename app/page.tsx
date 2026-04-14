"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { fetchJson } from "@/lib/fetchJson";
import type { Event } from "@/types";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-card px-5 py-4">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</p>
      <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [events,  setEvents]  = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const load = async () => {
    const res = await fetchJson<Event[]>("/api/events");
    if (res.ok) setEvents(res.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  async function handleSeed() {
    setSeeding(true);
    const res = await fetchJson<{ eventName: string }>("/api/seed", { method: "POST" });
    if (res.ok) {
      toast.success(`Demo created: "${res.data.eventName}"`);
      await load();
    } else {
      toast.error(res.error);
    }
    setSeeding(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage events, guests and invitations</p>
        </div>
        <div className="flex gap-2">
          {events.length === 0 && !loading && (
            <Button variant="secondary" size="sm" loading={seeding} onClick={handleSeed}>
              Load Demo
            </Button>
          )}
          <Link href="/events/new">
            <Button size="sm">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Event
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total"    value={events.length} />
        <StatCard label="Upcoming" value={events.filter(e => new Date(e.date) >= new Date()).length} />
        <StatCard label="Past"     value={events.filter(e => new Date(e.date) < new Date()).length} />
      </div>

      {loading && <div className="flex justify-center py-16"><Spinner size={6} /></div>}

      {!loading && events.length === 0 && (
        <div className="text-center py-20 rounded-2xl border border-dashed border-slate-200 bg-white">
          <div className="w-12 h-12 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold text-slate-700">No events yet</h2>
          <p className="text-sm text-slate-400 mt-1 mb-5">Create your first event or load demo data</p>
          <div className="flex gap-2 justify-center">
            <Button variant="secondary" size="sm" loading={seeding} onClick={handleSeed}>Load Demo</Button>
            <Link href="/events/new"><Button size="sm">Create Event</Button></Link>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => {
          const isPast = new Date(ev.date) < new Date();
          return (
            <Link key={ev.id} href={`/events/${ev.id}`}>
              <div className="group bg-white rounded-2xl border border-slate-100 shadow-card p-5 hover:shadow-card-md hover:border-primary-100 transition-all cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    isPast ? "bg-slate-100 text-slate-400" : "bg-primary-50 text-primary-600"
                  }`}>{isPast ? "Past" : "Upcoming"}</span>
                </div>
                <h3 className="font-semibold text-slate-900 text-sm">{ev.name}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(ev.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                </p>
                <p className="text-xs text-slate-400">{ev.organizer}</p>
                <p className="mt-3 text-xs text-primary-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  Open
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
