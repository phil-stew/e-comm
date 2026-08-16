import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings, orders } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import ConnectButton from "@/components/connect-button";

export default async function OwnerDashboardPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "owner") redirect("/dashboard/buyer");

  const db = getDb();
  const myListings = await db.query.listings.findMany({
    where: eq(listings.ownerId, user.id),
    orderBy: desc(listings.createdAt),
  });
  const myOrders = await db.query.orders.findMany({
    where: eq(orders.ownerId, user.id),
    orderBy: desc(orders.createdAt),
    limit: 20,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold mb-4">Payouts</h1>
        {user.stripeChargesEnabled ? (
          <p className="text-sm text-green-700 dark:text-green-400">
            Payouts are enabled. You&apos;ll receive funds directly to your bank
            account (minus the platform fee) as orders come in.
          </p>
        ) : (
          <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
            <p className="text-sm mb-3">
              Connect a Stripe account to start receiving payouts. You can create
              listings before finishing this, but buyers can&apos;t check out until
              it&apos;s done.
            </p>
            <ConnectButton
              label={
                user.stripeAccountId
                  ? "Finish Stripe onboarding"
                  : "Connect with Stripe"
              }
            />
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Your listings</h1>
          <Link
            href="/dashboard/owner/new"
            className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm"
          >
            New listing
          </Link>
        </div>
        {myListings.length === 0 ? (
          <p className="text-sm text-black/60 dark:text-white/60">
            You haven&apos;t posted anything yet.
          </p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10">
            {myListings.map((listing) => (
              <li key={listing.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{listing.title}</div>
                  <div className="text-sm text-black/60 dark:text-white/60">
                    {listing.type === "service" ? "Service" : "Item"} · $
                    {(listing.priceCents / 100).toFixed(2)}
                    {listing.type === "service" && ` · ${listing.durationMinutes} min`}
                  </div>
                </div>
                <Link href={`/listings/${listing.id}`} className="text-sm underline">
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h1 className="text-2xl font-semibold mb-4">Recent orders</h1>
        {myOrders.length === 0 ? (
          <p className="text-sm text-black/60 dark:text-white/60">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-black/10 dark:divide-white/10">
            {myOrders.map((order) => (
              <li key={order.id} className="py-3 flex items-center justify-between text-sm">
                <span>
                  ${(order.amountCents / 100).toFixed(2)}
                  {order.scheduledAt &&
                    ` · ${new Date(order.scheduledAt).toLocaleString()}`}
                </span>
                <span className="capitalize">{order.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
