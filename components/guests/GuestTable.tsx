"use client";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { usePolling } from "@/hooks/usePolling";
import type { Guest } from "@/types";

interface Props {
  eventId:   string;
  onSelect?: (g: Guest) => void;
}

export default function GuestTable({ eventId, onSelect }: Props) {
  const { data: guests, loading } = usePolling<Guest>(`/api/guests/${eventId}`, 5000);

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;

  if (!guests.length) {
    return (
      <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200">
        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
          <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <p className="text-sm font-medium text-slate-500">No guests yet</p>
        <p className="text-xs text-slate-400 mt-1">Import from Google Sheets or add manually</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-card overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 hidden sm:grid grid-cols-[1fr_1fr_80px_80px_100px_60px] gap-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">
        <span>Name</span><span>Phone</span><span>Type</span><span>Entries</span><span>Status</span><span>Card</span>
      </div>
      <div className="divide-y divide-slate-50">
        {guests.map((g) => (
          <div
            key={g.id}
            onClick={() => onSelect?.(g)}
            className={`px-5 py-3.5 flex flex-col sm:grid sm:grid-cols-[1fr_1fr_80px_80px_100px_60px] gap-2 sm:gap-3 sm:items-center ${
              onSelect ? "cursor-pointer hover:bg-slate-50" : ""
            }`}
          >
            <span className="font-medium text-slate-900 text-sm">{g.name}</span>
            <span className="text-slate-500 text-xs sm:text-sm">{g.phone}</span>
            <span className="text-slate-400 text-xs">{g.cardType}</span>
            <span className="text-slate-500 text-xs font-medium">{g.currentEntry}/{g.maxEntry}</span>
            <span><Badge status={g.status} /></span>
            <span>
              {g.cardUrl
                ? <a href={g.cardUrl} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                    className="text-xs text-primary-500 hover:text-primary-700 font-medium">View</a>
                : <span className="text-slate-200 text-xs">—</span>
              }
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
