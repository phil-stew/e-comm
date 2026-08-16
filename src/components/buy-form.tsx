"use client";

import { useState } from "react";
import { startCheckout } from "@/lib/actions/checkout";
import Calendar from "@/components/calendar";

export default function BuyForm({
  listingId,
  isService,
  availableDates,
  ctaLabel,
}: {
  listingId: string;
  isService: boolean;
  availableDates: string[];
  ctaLabel: string;
}) {
  const availableSet = new Set(availableDates);
  const [selectedDate, setSelectedDate] = useState<Set<string>>(new Set());
  const [time, setTime] = useState("12:00");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const chosenDate = Array.from(selectedDate)[0];

  return (
    <form
      action={async (formData) => {
        setError(null);
        setPending(true);
        try {
          if (isService) {
            if (!chosenDate) throw new Error("Please pick an available date.");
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
                onToggle={(iso) => setSelectedDate(new Set([iso]))}
                isDisabled={(iso) => !availableSet.has(iso)}
              />
              <div>
                <label className="block text-sm font-medium mb-1">Time</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                  className="rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
                />
              </div>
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
