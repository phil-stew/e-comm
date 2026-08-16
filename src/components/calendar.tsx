"use client";

import { useState } from "react";
import { ontarioHolidayNamesForYear } from "@/lib/ontario-holidays";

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

function Pill({ tone, children }: { tone: "holiday" | "task"; children: string }) {
  const toneClass =
    tone === "holiday"
      ? "bg-green-500/15 text-green-700 dark:text-green-400"
      : "bg-violet-500/15 text-violet-700 dark:text-violet-400";
  return (
    <span
      className={`block w-full truncate rounded-full px-1.5 py-0.5 text-[10px] leading-tight ${toneClass}`}
      title={children}
    >
      {tone === "holiday" ? "★ " : ""}
      {children}
    </span>
  );
}

export default function Calendar({
  selected,
  onToggle,
  isDisabled,
  markedDates,
  outlinedDates,
  getTooltip,
  getLabels,
  variant = "compact",
  allowPast = false,
}: {
  selected: Set<string>;
  onToggle: (iso: string) => void;
  /** Return true if this date can't be interacted with. Past dates are disabled unless allowPast. */
  isDisabled?: (iso: string) => boolean;
  /** Dates that get a small dot indicator underneath (compact) or a marker, e.g. dates with tasks. */
  markedDates?: Set<string>;
  /** Extra dates that get a colored ring around them, on top of Ontario statutory holidays (always outlined). */
  outlinedDates?: Set<string>;
  /** Extra hover text for a date in compact mode, e.g. the first task due that day. */
  getTooltip?: (iso: string) => string | undefined;
  /** All label pills to show for a date in expanded mode, e.g. every task due that day. */
  getLabels?: (iso: string) => string[];
  /** "compact": small circular day picker. "expanded": full-width dashboard view with inline labels. */
  variant?: "compact" | "expanded";
  allowPast?: boolean;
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
    allowPast ||
    new Date(year, month, 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  const holidaysThisMonth = ontarioHolidayNamesForYear(year);
  const expanded = variant === "expanded";

  return (
    <div
      className={
        expanded
          ? "w-full select-none"
          : "inline-block rounded-lg border border-black/10 dark:border-white/10 p-3 select-none"
      }
    >
      <div className={`flex items-center justify-between ${expanded ? "mb-3" : "mb-2"}`}>
        <button
          type="button"
          disabled={!canGoBack}
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="px-2 py-1 text-sm rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          ‹
        </button>
        <div className={expanded ? "text-lg font-semibold" : "text-sm font-medium"}>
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
      <div
        className={`grid grid-cols-7 text-xs text-center text-black/50 dark:text-white/50 ${expanded ? "border-b border-black/10 dark:border-white/10 pb-1" : "gap-1 mb-1"}`}
      >
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className={`grid grid-cols-7 ${expanded ? "" : "gap-1"}`}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} className={expanded ? "border-t border-black/10 dark:border-white/10 min-h-24" : ""} />;
          const iso = toISODate(d);
          const isPast = d < today;
          const disabled = (!allowPast && isPast) || (isDisabled?.(iso) ?? false);
          const isSelected = selected.has(iso);
          const isMarked = markedDates?.has(iso) ?? false;
          const holidayName = holidaysThisMonth.get(iso);
          const isOutlined = holidayName !== undefined || (outlinedDates?.has(iso) ?? false);
          const labels = getLabels?.(iso) ?? [];

          if (expanded) {
            return (
              <button
                key={iso}
                type="button"
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) onToggle(iso);
                }}
                className={`min-h-24 border-t border-black/10 dark:border-white/10 p-1.5 text-left align-top flex flex-col gap-1 cursor-pointer ${
                  disabled ? "opacity-50" : "hover:bg-black/5 dark:hover:bg-white/10"
                } ${isSelected ? "bg-black/5 dark:bg-white/10" : ""} ${
                  isOutlined ? "ring-1 ring-inset ring-red-500" : ""
                }`}
              >
                <span
                  className={`text-sm ${
                    isPast ? "text-black/30 dark:text-white/30" : "text-black/70 dark:text-white/70"
                  }`}
                >
                  {d.getDate()}
                </span>
                {holidayName && <Pill tone="holiday">{holidayName}</Pill>}
                {labels.map((label, idx) => (
                  <Pill key={idx} tone="task">
                    {label}
                  </Pill>
                ))}
              </button>
            );
          }

          const tooltip = [holidayName, getTooltip?.(iso)].filter(Boolean).join(" · ");
          return (
            <button
              key={iso}
              type="button"
              aria-disabled={disabled}
              onClick={() => {
                if (!disabled) onToggle(iso);
              }}
              title={tooltip || undefined}
              className={`relative h-8 w-8 text-sm rounded-full ${
                disabled ? "cursor-not-allowed" : "cursor-pointer"
              } ${
                isSelected
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : disabled
                    ? "text-black/20 dark:text-white/20"
                    : "hover:bg-black/5 dark:hover:bg-white/10"
              } ${isOutlined ? "ring-1 ring-inset ring-red-500" : ""}`}
            >
              {d.getDate()}
              {isMarked && (
                <span
                  className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full ${
                    isSelected ? "bg-white dark:bg-black" : "bg-orange-500"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
