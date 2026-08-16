import { and, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { listings, orders, serviceAvailability } from "@/lib/db/schema";
import BuyForm from "@/components/buy-form";

export default async function ListingPage({
  params,
}: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
  });
  if (!listing) notFound();

  let availableDates: string[] = [];
  if (listing.type === "service") {
    const todayIso = new Date().toISOString().slice(0, 10);
    const [availability, existingOrders] = await Promise.all([
      db.query.serviceAvailability.findMany({
        where: eq(serviceAvailability.listingId, listing.id),
      }),
      db.query.orders.findMany({
        where: and(eq(orders.listingId, listing.id), ne(orders.status, "cancelled")),
      }),
    ]);
    const bookedDates = new Set(
      existingOrders
        .filter((o) => o.scheduledAt)
        .map((o) => o.scheduledAt!.toISOString().slice(0, 10))
    );
    availableDates = availability
      .map((a) => a.date)
      .filter((date) => date >= todayIso && !bookedDates.has(date));
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {listing.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={listing.imageUrl}
          alt={listing.title}
          className="w-full aspect-video object-cover rounded-lg mb-6"
        />
      )}
      <div className="text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
        {listing.type}
      </div>
      <h1 className="text-2xl font-semibold">{listing.title}</h1>
      <p className="mt-2 text-black/70 dark:text-white/70 whitespace-pre-wrap">
        {listing.description}
      </p>
      <div className="mt-4 text-xl font-medium">
        ${(listing.priceCents / 100).toFixed(2)}
        {listing.type === "service" && (
          <span className="text-sm text-black/50 dark:text-white/50">
            {" "}
            · {listing.durationMinutes} min
          </span>
        )}
      </div>

      <BuyForm
        listingId={listing.id}
        isService={listing.type === "service"}
        availableDates={availableDates}
        ctaLabel={listing.type === "service" ? "Book & pay" : "Buy now"}
      />
    </div>
  );
}
