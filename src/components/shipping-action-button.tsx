"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markOrderPacked, markOrderShipped } from "@/lib/actions/fulfillment";

export default function ShippingActionButton({
  orderId,
  status,
}: {
  orderId: string;
  status: "needs_shipping" | "packed";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      if (status === "needs_shipping") {
        await markOrderPacked(orderId);
      } else {
        await markOrderShipped(orderId);
      }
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
        onClick={handleClick}
        disabled={pending}
        className="text-xs rounded border border-black/20 dark:border-white/20 px-2 py-1 disabled:opacity-50 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
      >
        {pending ? "…" : status === "needs_shipping" ? "Mark packed" : "Mark shipped"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
