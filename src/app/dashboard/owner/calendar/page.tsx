import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import { getOwnerTasks } from "@/lib/owner-tasks";
import OwnerTaskCalendar from "@/components/owner-task-calendar";

export default async function OwnerCalendarPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "owner") redirect("/dashboard/buyer");

  const tasks = await getOwnerTasks(user.id);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        <Link href="/dashboard/owner" className="text-sm underline">
          Back to dashboard
        </Link>
      </div>
      <OwnerTaskCalendar tasks={tasks} calendarVariant="expanded" />
    </div>
  );
}
