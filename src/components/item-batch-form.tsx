"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createListingItem } from "@/lib/actions/listings";
import { CATEGORIES } from "@/lib/categories";
import { resizeImageFile } from "@/lib/resize-image";

const MAX_ITEMS = 5;

export default function ItemBatchForm() {
  const router = useRouter();
  const [itemCount, setItemCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [createdCount, setCreatedCount] = useState(0);

  return (
    <form
      action={async (formData) => {
        setError(null);
        setPending(true);
        setCreatedCount(0);
        try {
          for (let i = 0; i < itemCount; i++) {
            const itemData = new FormData();
            itemData.set("type", "item");
            itemData.set("category", String(formData.get(`category-${i}`) ?? ""));
            itemData.set("title", String(formData.get(`title-${i}`) ?? ""));
            itemData.set(
              "description",
              String(formData.get(`description-${i}`) ?? "")
            );
            itemData.set("price", String(formData.get(`price-${i}`) ?? ""));
            itemData.set(
              "stockQuantity",
              String(formData.get(`stockQuantity-${i}`) ?? "")
            );
            const image = formData.get(`image-${i}`);
            if (image instanceof File && image.size > 0) {
              itemData.set("image", await resizeImageFile(image));
            }
            try {
              await createListingItem(itemData);
              setCreatedCount((c) => c + 1);
            } catch (e) {
              throw new Error(
                `Item ${i + 1}: ${e instanceof Error ? e.message : "Something went wrong."}`
              );
            }
          }
          router.push("/dashboard/owner");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
        } finally {
          setPending(false);
        }
      }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: itemCount }).map((_, i) => (
          <ItemCard key={i} index={i} />
        ))}
      </div>

      <div className="flex items-center gap-4">
        {itemCount < MAX_ITEMS && (
          <button
            type="button"
            onClick={() => setItemCount((c) => Math.min(MAX_ITEMS, c + 1))}
            className="text-sm underline cursor-pointer"
          >
            + Add another item ({itemCount}/{MAX_ITEMS})
          </button>
        )}
        {itemCount > 1 && (
          <button
            type="button"
            onClick={() => setItemCount((c) => Math.max(1, c - 1))}
            className="text-sm text-red-600 underline cursor-pointer"
          >
            Remove last item
          </button>
        )}
      </div>

      {pending && createdCount > 0 && (
        <p className="text-sm text-black/50 dark:text-white/50">
          Posted {createdCount} of {itemCount}…
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm disabled:opacity-50 cursor-pointer"
      >
        {pending ? "Posting…" : itemCount === 1 ? "Post listing" : `Post ${itemCount} listings`}
      </button>
    </form>
  );
}

function ItemCard({ index }: { index: number }) {
  return (
    <div className="rounded-lg border border-black/10 dark:border-white/10 p-4 space-y-4">
      <div className="text-sm font-medium text-black/60 dark:text-white/60">
        Item {index + 1}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Category</label>
        <select
          name={`category-${index}`}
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
          name={`title-${index}`}
          required
          className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          name={`description-${index}`}
          required
          rows={2}
          className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
        />
      </div>

      <div className="flex gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1">Price (CAD)</label>
          <input
            name={`price-${index}`}
            type="number"
            min="0.01"
            step="0.01"
            required
            className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
          />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1">In stock</label>
          <input
            name={`stockQuantity-${index}`}
            type="number"
            min="0"
            step="1"
            required
            className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Photo (optional)</label>
        <input name={`image-${index}`} type="file" accept="image/*" />
      </div>
    </div>
  );
}
