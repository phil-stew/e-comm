import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { setRole } from "./actions";

export default async function OnboardingPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (user.role) redirect("/dashboard");

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-semibold mb-2">How will you use Marketplace?</h1>
      <p className="text-sm text-black/60 dark:text-white/60 mb-8">
        You can do both later, but let&apos;s start with what brings you here today.
      </p>
      <div className="grid gap-4">
        <form action={setRole.bind(null, "buyer")}>
          <button
            type="submit"
            className="w-full text-left rounded-lg border border-black/10 dark:border-white/10 p-4 hover:border-black/30 dark:hover:border-white/30 cursor-pointer"
          >
            <div className="font-medium">I want to buy</div>
            <div className="text-sm text-black/60 dark:text-white/60">
              Browse items and book services from sellers.
            </div>
          </button>
        </form>
        <form action={setRole.bind(null, "owner")}>
          <button
            type="submit"
            className="w-full text-left rounded-lg border border-black/10 dark:border-white/10 p-4 hover:border-black/30 dark:hover:border-white/30 cursor-pointer"
          >
            <div className="font-medium">I want to sell</div>
            <div className="text-sm text-black/60 dark:text-white/60">
              List items or services and get paid out directly.
            </div>
          </button>
        </form>
      </div>
    </div>
  );
}
