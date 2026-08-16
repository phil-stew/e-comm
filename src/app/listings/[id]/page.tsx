import { and, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { listings, orders, serviceHours, serviceBlockedDates } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";
import { upcomingDatesForWeekdays } from "@/lib/weekly-hours";
import BuyForm from "@/components/buy-form";
import StockTag from "@/components/stock-tag";

export default async function ListingPage({
  params,
}: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, id),
  });
  if (!listing) notFound();

  const viewer = await getOrCreateUser();
  const isOwnerAccount = viewer?.role === "owner";
  const isOutOfStock =
    listing.type === "item" && listing.stockQuantity !== null && listing.stockQuantity <= 0;

  let availableDates: string[] = [];
  let hoursByDay: Record<number, { startTime: string; endTime: string }> = {};
  if (listing.type === "service") {
    const [hours, existingOrders, blocked] = await Promise.all([
      db.query.serviceHours.findMany({
        where: eq(serviceHours.listingId, listing.id),
      }),
      db.query.orders.findMany({
        where: and(eq(orders.listingId, listing.id), ne(orders.status, "cancelled")),
      }),
      db.query.serviceBlockedDates.findMany({
        where: eq(serviceBlockedDates.listingId, listing.id),
      }),
    ]);
    const bookedDates = new Set(
      existingOrders
        .filter((o) => o.scheduledAt)
        .map((o) => o.scheduledAt!.toISOString().slice(0, 10))
    );
    const blockedDates = new Set(blocked.map((b) => b.date));
    hoursByDay = Object.fromEntries(
      hours.map((h) => [h.dayOfWeek, { startTime: h.startTime, endTime: h.endTime }])
    );
    availableDates = upcomingDatesForWeekdays(
      new Set(hours.map((h) => h.dayOfWeek))
    ).filter((date) => !bookedDates.has(date) && !blockedDates.has(date));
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
      <div className="mt-4 flex items-center gap-2 text-xl font-medium">
        {formatPrice(listing.priceCents)}
        {listing.type === "service" && (
          <span className="text-sm text-black/50 dark:text-white/50">
            · {listing.durationMinutes} min
          </span>
        )}
        {listing.type === "item" && <StockTag stockQuantity={listing.stockQuantity} />}
      </div>

      {isOwnerAccount ? (
        <p className="mt-6 text-sm text-black/60 dark:text-white/60">
          Seller accounts can&apos;t make purchases. Sign in as a buyer to
          {listing.type === "service" ? " book this service" : " buy this item"}.
        </p>
      ) : isOutOfStock ? (
        <p className="mt-6 text-sm text-black/60 dark:text-white/60">
          This item is out of stock.
        </p>
      ) : (
        <BuyForm
          listingId={listing.id}
          isService={listing.type === "service"}
          availableDates={availableDates}
          hoursByDay={hoursByDay}
          ctaLabel={listing.type === "service" ? "Book & pay" : "Buy now"}
        />
      )}
    </div>
  );
}
