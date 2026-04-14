"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fetchJson } from "@/lib/fetchJson";
import Spinner from "@/components/ui/Spinner";
import type { Event } from "@/types";

export default function ScanPage() {
  const router = useRouter();
  const [events,  setEvents]  = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJson<Event[]>("/api/events").then(r => {
      if (r.ok) {
        const upcoming = r.data.filter(e => new Date(e.date) >= new Date());
        if (upcoming.length === 1) {
          router.replace(`/events/${upcoming[0].id}/scan`);
          return;
        }
        setEvents(r.data);
      }
      setLoading(false);
    });
  }, [router]);

  if (loading) return <div className="flex justify-center py-20"><Spinner size={6} /></div>;

  return (
    <div className="space-y-5 max-w-md mx-auto">
      <div>
        <h1 className="text-xl font-bold text-slate-900">QR Scanner</h1>
        <p className="text-sm text-slate-400 mt-0.5">Select an event to start scanning guests</p>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
          <svg className="w-12 h-12 text-slate-200 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          </svg>
          <p className="text-sm font-medium text-slate-600">No events yet</p>
          <p className="text-xs text-slate-400 mt-1 mb-4">Create an event first</p>
          <Link href="/events/new"
            className="inline-flex items-center gap-2 bg-primary-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-primary-600 transition-colors">
            Create Event
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {events.map(ev => {
            const isPast = new Date(ev.date) < new Date();
            return (
              <Link key={ev.id} href={`/events/${ev.id}/scan`}>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-4 flex items-center gap-4 hover:border-primary-200 hover:shadow-card-md transition-all cursor-pointer group">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${isPast ? "bg-slate-100" : "bg-emerald-50"}`}>
                    <svg className={`w-5 h-5 ${isPast ? "text-slate-400" : "text-emerald-500"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">{ev.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(ev.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isPast ? "bg-slate-100 text-slate-400" : "bg-emerald-50 text-emerald-600"}`}>
                      {isPast ? "Past" : "Live"}
                    </span>
                    <svg className="w-4 h-4 text-slate-300 group-hover:text-primary-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
