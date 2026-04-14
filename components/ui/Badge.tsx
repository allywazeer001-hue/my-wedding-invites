import clsx from "clsx";
import type { GuestStatus } from "@/types";

const CONFIG: Record<GuestStatus, { label: string; dot: string; cls: string }> = {
  UNUSED:         { label: "Unused",   dot: "bg-slate-300",   cls: "bg-slate-50 text-slate-500 border border-slate-200" },
  PARTIALLY_USED: { label: "Partial",  dot: "bg-amber-400",   cls: "bg-amber-50 text-amber-700 border border-amber-200" },
  FULLY_USED:     { label: "Used",     dot: "bg-emerald-400", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
};

export default function Badge({ status }: { status: GuestStatus }) {
  const { label, dot, cls } = CONFIG[status] ?? CONFIG.UNUSED;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", cls)}>
      <span className={clsx("w-1.5 h-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}
