"use client";

import { useState } from "react";
import { createListing } from "@/lib/actions/listings";
import { CATEGORIES } from "@/lib/categories";
import { resizeImageFile } from "@/lib/resize-image";
import WeeklyHoursEditor from "@/components/weekly-hours-editor";
import type { WeeklyHour } from "@/lib/weekly-hours";

export default function NewListingPage() {
  const [type, setType] = useState<"item" | "service">("item");
  const [weeklyHours, setWeeklyHours] = useState<WeeklyHour[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-6">New listing</h1>
      <form
        action={async (formData) => {
          setError(null);
          setPending(true);
          try {
            if (type === "service" && weeklyHours.length === 0) {
              throw new Error("Set at least one day's hours.");
            }
            const image = formData.get("image");
            if (image instanceof File && image.size > 0) {
              formData.set("image", await resizeImageFile(image));
            }
            formData.set("weeklyHours", JSON.stringify(weeklyHours));
            await createListing(formData);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong.");
          } finally {
            setPending(false);
          }
        }}
        className="flex flex-col md:flex-row md:items-start gap-x-10 gap-y-6"
      >
        <div className="w-full md:max-w-sm space-y-4">
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                value="item"
                checked={type === "item"}
                onChange={() => setType("item")}
              />
              Item
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="type"
                value="service"
                checked={type === "service"}
                onChange={() => setType("service")}
              />
              Service
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              name="category"
              required
              defaultValue=""
              className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
            >
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug} className="text-black">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              name="title"
              required
              className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              name="description"
              required
              rows={3}
              className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1">Price (CAD)</label>
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                required
                className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
              />
            </div>

            {type === "item" && (
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">In stock</label>
                <input
                  name="stockQuantity"
                  type="number"
                  min="0"
                  step="1"
                  required
                  className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
                />
              </div>
            )}

            {type === "service" && (
              <div className="flex-1">
                <label className="block text-sm font-medium mb-1">Duration (min)</label>
                <input
                  name="durationMinutes"
                  type="number"
                  min="1"
                  required
                  className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Photo (optional)</label>
            <input name="image" type="file" accept="image/*" />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={pending}
            className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {pending ? "Posting…" : "Post listing"}
          </button>
        </div>

        {type === "service" && (
          <div className="w-full md:flex-1">
            <label className="block text-sm font-medium mb-1">Days & hours available</label>
            <p className="text-xs text-black/50 dark:text-white/50 mb-2">
              Click a day, then set the hours you&apos;re available. Buyers can book
              any time within that range.
            </p>
            <WeeklyHoursEditor onChange={setWeeklyHours} />
          </div>
        )}
      </form>
    </div>
  );
}
