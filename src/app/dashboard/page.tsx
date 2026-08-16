import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  redirect(user.role === "owner" ? "/dashboard/owner" : "/dashboard/buyer");
}
