"use client";

import { useState } from "react";

function toISODate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function Calendar({
  selected,
  onToggle,
  isDisabled,
}: {
  selected: Set<string>;
  onToggle: (iso: string) => void;
  /** Return true if this date can't be interacted with. Past dates are always disabled. */
  isDisabled?: (iso: string) => boolean;
}) {
  const today = startOfToday();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(startWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const canGoBack =
    new Date(year, month, 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <div className="inline-block rounded-lg border border-black/10 dark:border-white/10 p-3 select-none">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          disabled={!canGoBack}
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="px-2 py-1 text-sm rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          ‹
        </button>
        <div className="text-sm font-medium">
          {viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </div>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          className="px-2 py-1 text-sm rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs text-center text-black/50 dark:text-white/50 mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const iso = toISODate(d);
          const isPast = d < today;
          const disabled = isPast || (isDisabled?.(iso) ?? false);
          const isSelected = selected.has(iso);
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => onToggle(iso)}
              className={`h-8 w-8 text-sm rounded-full cursor-pointer disabled:cursor-not-allowed ${
                isSelected
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : disabled
                    ? "text-black/20 dark:text-white/20"
                    : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
