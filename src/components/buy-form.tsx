"use client";

import { useMemo, useState } from "react";
import { startCheckout } from "@/lib/actions/checkout";
import Calendar from "@/components/calendar";
import { formatTimeLabel } from "@/lib/weekly-hours";

export default function BuyForm({
  listingId,
  isService,
  availableDates,
  hoursByDay,
  ctaLabel,
}: {
  listingId: string;
  isService: boolean;
  availableDates: string[];
  hoursByDay: Record<number, { startTime: string; endTime: string }>;
  ctaLabel: string;
}) {
  const availableSet = new Set(availableDates);
  const [selectedDate, setSelectedDate] = useState<Set<string>>(new Set());
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const chosenDate = Array.from(selectedDate)[0];
  const range = useMemo(() => {
    if (!chosenDate) return null;
    const dayOfWeek = new Date(chosenDate + "T00:00:00").getDay();
    return hoursByDay[dayOfWeek] ?? null;
  }, [chosenDate, hoursByDay]);
  // Native time inputs cap at 23:59, so treat "24:00" the same way.
  const maxTime = range?.endTime === "24:00" ? "23:59" : range?.endTime;

  return (
    <form
      action={async (formData) => {
        setError(null);
        setPending(true);
        try {
          if (isService) {
            if (!chosenDate) throw new Error("Please pick an available date.");
            if (!time) throw new Error("Please pick a time.");
            formData.set("scheduledAt", `${chosenDate}T${time}`);
          }
          await startCheckout(formData);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
          setPending(false);
        }
      }}
      className="mt-6 space-y-3"
    >
      <input type="hidden" name="listingId" value={listingId} />
      {isService && (
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            Choose an available date
          </label>
          {availableDates.length === 0 ? (
            <p className="text-sm text-black/60 dark:text-white/60">
              This seller has no open dates right now.
            </p>
          ) : (
            <>
              <Calendar
                selected={selectedDate}
                onToggle={(iso) => {
                  setSelectedDate(new Set([iso]));
                  setTime("");
                }}
                isDisabled={(iso) => !availableSet.has(iso)}
              />
              {range && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Time ({formatTimeLabel(range.startTime)} –{" "}
                    {formatTimeLabel(range.endTime)})
                  </label>
                  <input
                    type="time"
                    value={time}
                    min={range.startTime}
                    max={maxTime}
                    onChange={(e) => setTime(e.target.value)}
                    required
                    className="rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending || (isService && availableDates.length === 0)}
        className="rounded bg-black text-white dark:bg-white dark:text-black px-5 py-2.5 text-sm disabled:opacity-50 cursor-pointer"
      >
        {pending ? "Redirecting to checkout…" : ctaLabel}
      </button>
    </form>
  );
}
