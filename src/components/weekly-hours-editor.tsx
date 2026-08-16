"use client";

import { useState } from "react";
import { DAY_NAMES, type WeeklyHour } from "@/lib/weekly-hours";

type Range = { startTime: string; endTime: string };
const DEFAULT_RANGE: Range = { startTime: "09:00", endTime: "17:00" };

function emit(configured: Record<number, Range>, onChange: (hours: WeeklyHour[]) => void) {
  onChange(
    Object.entries(configured).map(([dayOfWeek, range]) => ({
      dayOfWeek: Number(dayOfWeek),
      startTime: range.startTime,
      endTime: range.endTime,
    }))
  );
}

export default function WeeklyHoursEditor({
  initial,
  onChange,
}: {
  initial?: WeeklyHour[];
  onChange: (hours: WeeklyHour[]) => void;
}) {
  const [configured, setConfigured] = useState<Record<number, Range>>(() =>
    Object.fromEntries(
      (initial ?? []).map((h) => [h.dayOfWeek, { startTime: h.startTime, endTime: h.endTime }])
    )
  );
  const [activeDay, setActiveDay] = useState<number | null>(null);

  function selectDay(day: number) {
    setActiveDay(day);
    if (!(day in configured)) {
      const next = { ...configured, [day]: { ...DEFAULT_RANGE } };
      setConfigured(next);
      emit(next, onChange);
    }
  }

  function updateActiveDay(patch: Partial<Range>) {
    if (activeDay === null) return;
    const next = { ...configured, [activeDay]: { ...configured[activeDay], ...patch } };
    setConfigured(next);
    emit(next, onChange);
  }

  function removeActiveDay() {
    if (activeDay === null) return;
    const next = { ...configured };
    delete next[activeDay];
    setConfigured(next);
    emit(next, onChange);
    setActiveDay(null);
  }

  const active = activeDay !== null ? configured[activeDay] : null;

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {DAY_NAMES.map((name, i) => {
          const isConfigured = i in configured;
          const isActive = activeDay === i;
          return (
            <button
              key={name}
              type="button"
              onClick={() => selectDay(i)}
              className={`h-9 w-9 rounded-full text-xs font-medium cursor-pointer border ${
                isActive
                  ? "bg-black text-white dark:bg-white dark:text-black border-transparent"
                  : isConfigured
                    ? "border-black/40 dark:border-white/40"
                    : "border-black/10 dark:border-white/10 text-black/50 dark:text-white/50 hover:border-black/30 dark:hover:border-white/30"
              }`}
              title={name}
            >
              {name.slice(0, 2)}
            </button>
          );
        })}
      </div>

      {active ? (
        <div className="rounded-lg border border-black/10 dark:border-white/10 p-3 space-y-2">
          <div className="text-sm font-medium">{DAY_NAMES[activeDay!]}</div>
          <div className="flex items-center gap-2 text-sm">
            <input
              type="time"
              value={active.startTime}
              onChange={(e) => updateActiveDay({ startTime: e.target.value })}
              className="rounded border border-black/20 dark:border-white/20 bg-transparent px-2 py-1"
            />
            <span className="text-black/40 dark:text-white/40">to</span>
            <input
              type="time"
              value={active.endTime}
              onChange={(e) => updateActiveDay({ endTime: e.target.value })}
              className="rounded border border-black/20 dark:border-white/20 bg-transparent px-2 py-1"
            />
          </div>
          <button
            type="button"
            onClick={removeActiveDay}
            className="text-xs text-red-600 underline cursor-pointer"
          >
            Remove this day
          </button>
        </div>
      ) : (
        <p className="text-xs text-black/50 dark:text-white/50">
          Click a day above to set your hours for it.
        </p>
      )}

      {Object.keys(configured).length > 0 && (
        <ul className="text-xs text-black/60 dark:text-white/60 space-y-0.5">
          {Object.entries(configured)
            .sort(([a], [b]) => Number(a) - Number(b))
            .map(([day, range]) => (
              <li key={day}>
                {DAY_NAMES[Number(day)]}: {range.startTime}–{range.endTime}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
