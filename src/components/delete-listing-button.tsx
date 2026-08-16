"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteListing } from "@/lib/actions/listings";

export default function DeleteListingButton({
  listingId,
  title,
}: {
  listingId: string;
  title: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!window.confirm(`Delete "${title}"? It will no longer be visible to buyers.`)) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      await deleteListing(listingId);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="text-sm text-red-600 underline disabled:opacity-50 cursor-pointer"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
