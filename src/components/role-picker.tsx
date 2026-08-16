"use client";

import { useState } from "react";
import { setRole } from "@/app/onboarding/actions";

export default function RolePicker() {
  const [showCodeField, setShowCodeField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(role: "buyer" | "owner", formData: FormData) {
    setError(null);
    setPending(true);
    try {
      await setRole(role, formData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPending(false);
    }
  }

  return (
    <div className="grid gap-4">
      <form action={(formData) => submit("buyer", formData)}>
        <button
          type="submit"
          disabled={pending}
          className="w-full text-left rounded-lg border border-black/10 dark:border-white/10 p-4 hover:border-black/30 dark:hover:border-white/30 disabled:opacity-50 cursor-pointer"
        >
          <div className="font-medium">I want to buy</div>
          <div className="text-sm text-black/60 dark:text-white/60">
            Browse items and book services from sellers.
          </div>
        </button>
      </form>

      <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
        <div className="font-medium">I want to sell</div>
        <div className="text-sm text-black/60 dark:text-white/60 mb-3">
          List items or services and get paid out directly. Requires a seller
          code — seller accounts can&apos;t make purchases.
        </div>
        {showCodeField ? (
          <form action={(formData) => submit("owner", formData)} className="space-y-2">
            <input
              name="code"
              placeholder="Seller code"
              required
              autoFocus
              className="w-full rounded border border-black/20 dark:border-white/20 bg-transparent px-3 py-2 text-sm"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={pending}
              className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm disabled:opacity-50 cursor-pointer"
            >
              {pending ? "Verifying…" : "Continue as seller"}
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowCodeField(true)}
            className="text-sm underline cursor-pointer"
          >
            Enter seller code
          </button>
        )}
      </div>
    </div>
  );
}
