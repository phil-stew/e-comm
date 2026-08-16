import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders, listings } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";

export default async function BuyerDashboardPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "buyer") redirect("/dashboard/owner");

  const db = getDb();
  const myOrders = await db.query.orders.findMany({
    where: eq(orders.buyerId, user.id),
    orderBy: desc(orders.createdAt),
  });
  const listingTitles = new Map(
    (
      await Promise.all(
        myOrders.map((o) =>
          db.query.listings.findFirst({ where: eq(listings.id, o.listingId) })
        )
      )
    )
      .filter((l): l is NonNullable<typeof l> => !!l)
      .map((l) => [l.id, l.title])
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-6">Your orders & bookings</h1>
      {myOrders.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">
          Nothing yet.{" "}
          <Link href="/" className="underline">
            Browse the marketplace
          </Link>
          .
        </p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {myOrders.map((order) => (
            <li key={order.id} className="py-3 flex items-center justify-between">
              <Link href={`/orders/${order.id}`} className="text-sm">
                <div className="font-medium">
                  {listingTitles.get(order.listingId) ?? "Listing"}
                </div>
                <div className="text-black/60 dark:text-white/60">
                  {formatPrice(order.amountCents)}
                  {order.scheduledAt &&
                    ` · ${new Date(order.scheduledAt).toLocaleString()}`}
                </div>
              </Link>
              <span className="text-sm capitalize">{order.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
