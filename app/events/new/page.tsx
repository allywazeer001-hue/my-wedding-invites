import Link from "next/link";
import EventForm from "@/components/events/EventForm";

export default function NewEventPage() {
  return (
    <div className="max-w-lg space-y-5">
      <div>
        <Link href="/events" className="text-xs text-slate-400 hover:text-slate-600 inline-flex items-center gap-1 mb-3">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Events
        </Link>
        <h1 className="text-xl font-bold text-slate-900">New Event</h1>
        <p className="text-sm text-slate-400 mt-0.5">Fill in the details below to create your event</p>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-6">
        <EventForm />
      </div>
    </div>
  );
}
