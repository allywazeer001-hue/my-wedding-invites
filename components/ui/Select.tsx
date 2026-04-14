import clsx from "clsx";
import type { SelectHTMLAttributes } from "react";

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label?:   string;
  error?:   string;
  options:  { label: string; value: string | number }[];
}

export default function Select({ label, error, options, className, id, ...rest }: Props) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={clsx(
          "rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900",
          "transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400",
          error ? "border-red-300" : "border-slate-200 hover:border-slate-300",
          className
        )}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
