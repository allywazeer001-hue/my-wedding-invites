import clsx from "clsx";

export default function Spinner({ size = 5, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={clsx(`h-${size} w-${size} animate-spin text-primary-500`, className)}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}
