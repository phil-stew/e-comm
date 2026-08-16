import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import RolePicker from "@/components/role-picker";

export default async function OnboardingPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (user.role) redirect("/dashboard");

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-semibold mb-2">How will you use Marketplace?</h1>
      <p className="text-sm text-black/60 dark:text-white/60 mb-8">
        Buyer and seller are separate accounts — pick one to get started.
      </p>
      <RolePicker />
    </div>
  );
}
