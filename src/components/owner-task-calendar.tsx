"use client";

import { useState } from "react";
import Calendar from "@/components/calendar";
import { markOrderFulfilled } from "@/lib/actions/fulfillment";
import { formatPrice } from "@/lib/currency";

export type OwnerTask = {
  orderId: string;
  title: string;
  type: "item" | "service";
  /** ISO date (YYYY-MM-DD), null for items which have no fixed date. */
  date: string | null;
  amountCents: number;
};

export default function OwnerTaskCalendar({
  tasks,
  calendarVariant = "compact",
}: {
  tasks: OwnerTask[];
  calendarVariant?: "compact" | "expanded";
}) {
  const [items, setItems] = useState(tasks);
  const [selectedDate, setSelectedDate] = useState<Set<string>>(new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);

  const markedDates = new Set(items.filter((t) => t.date).map((t) => t.date!));
  const activeDate = Array.from(selectedDate)[0];

  const tasksByDate = new Map<string, string[]>();
  for (const t of items) {
    if (t.date) {
      tasksByDate.set(t.date, [...(tasksByDate.get(t.date) ?? []), t.title]);
    }
  }

  const shipments = items.filter((t) => t.type === "item");
  const services = items
    .filter((t) => t.type === "service")
    .filter((t) => !activeDate || t.date === activeDate)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));

  async function markDone(orderId: string) {
    setPendingId(orderId);
    try {
      await markOrderFulfilled(orderId);
      setItems((prev) => prev.filter((t) => t.orderId !== orderId));
    } catch {
      // leave it in the list; owner can retry
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <Calendar
        variant={calendarVariant}
        selected={selectedDate}
        onToggle={(iso) =>
          setSelectedDate((prev) => (prev.has(iso) ? new Set() : new Set([iso])))
        }
        markedDates={markedDates}
        getTooltip={(iso) => tasksByDate.get(iso)?.[0]}
        getLabels={(iso) => tasksByDate.get(iso) ?? []}
        allowPast
      />

      <div>
        <h2 className="text-sm font-semibold mb-2">To-do</h2>
        {items.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">
            Nothing needs your attention right now.
          </p>
        ) : (
          <div className="space-y-4">
            {shipments.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wide text-black/50 dark:text-white/50 mb-1">
                  Needs shipping
                </div>
                <ul className="space-y-1">
                  {shipments.map((t) => (
                    <TaskRow
                      key={t.orderId}
                      task={t}
                      pending={pendingId === t.orderId}
                      onDone={() => markDone(t.orderId)}
                    />
                  ))}
                </ul>
              </div>
            )}
            {services.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wide text-black/50 dark:text-white/50 mb-1">
                  {activeDate ? "Selected date" : "Upcoming services"}
                </div>
                <ul className="space-y-1">
                  {services.map((t) => (
                    <TaskRow
                      key={t.orderId}
                      task={t}
                      pending={pendingId === t.orderId}
                      onDone={() => markDone(t.orderId)}
                    />
                  ))}
                </ul>
              </div>
            )}
            {activeDate && services.length === 0 && (
              <p className="text-sm text-black/50 dark:text-white/50">
                Nothing scheduled that day.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TaskRow({
  task,
  pending,
  onDone,
}: {
  task: OwnerTask;
  pending: boolean;
  onDone: () => void;
}) {
  return (
    <li className="flex items-center justify-between gap-2 rounded border border-black/10 dark:border-white/10 px-3 py-2 text-sm">
      <div className="min-w-0">
        <div className="truncate">{task.title}</div>
        <div className="text-xs text-black/50 dark:text-white/50">
          {formatPrice(task.amountCents)}
          {task.date && ` · ${new Date(task.date + "T00:00:00").toLocaleDateString()}`}
        </div>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={onDone}
        className="shrink-0 text-xs rounded border border-black/20 dark:border-white/20 px-2 py-1 disabled:opacity-50 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
      >
        {pending ? "…" : task.type === "item" ? "Mark shipped" : "Mark complete"}
      </button>
    </li>
  );
}
