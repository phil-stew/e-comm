"use client";

import { useState } from "react";
import { startConnectOnboarding } from "@/lib/actions/connect";

export default function ConnectButton({ label }: { label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      action={async () => {
        setError(null);
        setPending(true);
        try {
          await startConnectOnboarding();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
          setPending(false);
        }
      }}
    >
      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm disabled:opacity-50 cursor-pointer"
      >
        {pending ? "Redirecting…" : label}
      </button>
    </form>
  );
}
