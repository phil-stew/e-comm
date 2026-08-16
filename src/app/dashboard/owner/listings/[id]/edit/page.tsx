import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { listings, serviceHours } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import EditListingForm from "@/components/edit-listing-form";

export default async function EditListingPage({
  params,
}: PageProps<"/dashboard/owner/listings/[id]/edit">) {
  const { id } = await params;
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "owner") redirect("/dashboard/buyer");

  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
  });
  if (!listing || listing.ownerId !== user.id) notFound();

  let initialWeeklyHours: { dayOfWeek: number; startTime: string; endTime: string }[] = [];
  if (listing.type === "service") {
    const hours = await db.query.serviceHours.findMany({
      where: eq(serviceHours.listingId, listing.id),
    });
    initialWeeklyHours = hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      startTime: h.startTime,
      endTime: h.endTime,
    }));
  }

  return <EditListingForm listing={listing} initialWeeklyHours={initialWeeklyHours} />;
}
