import clsx from "clsx";
import type { InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?:  string;
}

export default function Input({ label, error, hint, className, id, ...rest }: Props) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={clsx(
          "rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-300",
          "transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400",
          error ? "border-red-300 bg-red-50/30" : "border-slate-200 hover:border-slate-300",
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      {hint  && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
