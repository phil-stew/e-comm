import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";
import DeleteListingButton from "@/components/delete-listing-button";

export default async function OwnerListingsPage({
  searchParams,
}: PageProps<"/dashboard/owner/listings">) {
  const { type: typeParam } = await searchParams;
  const type = typeParam === "service" ? "service" : "item";

  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "owner") redirect("/dashboard/buyer");

  const db = getDb();
  const myListings = await db.query.listings.findMany({
    where: and(
      eq(listings.ownerId, user.id),
      eq(listings.type, type),
      eq(listings.active, true)
    ),
    orderBy: desc(listings.createdAt),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-semibold">
          {type === "item" ? "Item listings" : "Service listings"}
        </h1>
        <Link href="/dashboard/owner" className="text-sm underline">
          Back to dashboard
        </Link>
      </div>
      <p className="text-sm text-black/50 dark:text-white/50 mb-6">
        {myListings.length} active {type} listing{myListings.length === 1 ? "" : "s"}
      </p>

      {myListings.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">Nothing here yet.</p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {myListings.map((listing) => (
            <li key={listing.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-medium truncate">{listing.title}</div>
                <div className="text-sm text-black/60 dark:text-white/60">
                  {formatPrice(listing.priceCents)}
                  {listing.type === "service" && ` · ${listing.durationMinutes} min`}
                  {listing.type === "item" &&
                    listing.stockQuantity !== null &&
                    ` · ${listing.stockQuantity} in stock`}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link href={`/listings/${listing.id}`} className="text-sm underline">
                  View
                </Link>
                <Link
                  href={`/dashboard/owner/listings/${listing.id}/edit`}
                  className="text-sm underline"
                >
                  Edit
                </Link>
                <DeleteListingButton listingId={listing.id} title={listing.title} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
