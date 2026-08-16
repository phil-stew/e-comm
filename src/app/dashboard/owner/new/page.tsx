"use client";

import { useState } from "react";
import { createListing } from "@/lib/actions/listings";
import { CATEGORIES } from "@/lib/categories";
import { resizeImageFile } from "@/lib/resize-image";
import Calendar from "@/components/calendar";

export default function NewListingPage() {
  const [type, setType] = useState<"item" | "service">("item");
  const [availability, setAvailability] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-6">New listing</h1>
      <form
        action={async (formData) => {
          setError(null);
          setPending(true);
          try {
            if (type === "service" && availability.size === 0) {
              throw new Error("Select at least one available date.");
            }
            const image = formData.get("image");
            if (image instanceof File && image.size > 0) {
              formData.set("image", await resizeImageFile(image));
            }
            formData.set("availability", Array.from(availability).join(","));
            await createListing(formData);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong.");
          } finally {
            setPending(false);
          }
        }}
        className="space-y-4"
      >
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
            rows={4}
            className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Price (USD)</label>
          <input
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            required
            className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
          />
        </div>

        {type === "service" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">
                Duration (minutes)
              </label>
              <input
                name="durationMinutes"
                type="number"
                min="1"
                required
                className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Available dates
              </label>
              <p className="text-xs text-black/50 dark:text-white/50 mb-2">
                Tap every date you&apos;re available to provide this service. Buyers
                will only be able to request dates you select here.
              </p>
              <Calendar
                selected={availability}
                onToggle={(iso) =>
                  setAvailability((prev) => {
                    const next = new Set(prev);
                    if (next.has(iso)) next.delete(iso);
                    else next.add(iso);
                    return next;
                  })
                }
              />
            </div>
          </>
        )}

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
      </form>
    </div>
  );
}
