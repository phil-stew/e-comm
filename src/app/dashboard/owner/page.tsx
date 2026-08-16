import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings, orders } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";
import { getOwnerTasks } from "@/lib/owner-tasks";
import ConnectButton from "@/components/connect-button";
import OwnerTaskCalendar from "@/components/owner-task-calendar";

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

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthlyOrders = await db.query.orders.findMany({
    where: and(
      eq(orders.ownerId, user.id),
      eq(orders.status, "paid"),
      gte(orders.createdAt, monthStart)
    ),
  });
  const paidOrders = await db.query.orders.findMany({
    where: and(eq(orders.ownerId, user.id), eq(orders.status, "paid")),
  });
  const needsShippingCount = paidOrders.filter(
    (o) => o.shippingStatus === "needs_shipping"
  ).length;
  const packedCount = paidOrders.filter((o) => o.shippingStatus === "packed").length;
  const shippedCount = paidOrders.filter((o) => o.shippingStatus === "shipped").length;

  const listingById = new Map(myListings.map((l) => [l.id, l]));

  const activeListings = myListings.filter((l) => l.active);
  const itemListingCount = activeListings.filter((l) => l.type === "item").length;
  const serviceListingCount = activeListings.filter((l) => l.type === "service").length;

  const itemsSold = monthlyOrders.filter(
    (o) => listingById.get(o.listingId)?.type === "item"
  ).length;
  const servicesProvided = monthlyOrders.filter(
    (o) => listingById.get(o.listingId)?.type === "service"
  ).length;
  const incomeCents = monthlyOrders.reduce(
    (sum, o) => sum + (o.amountCents - o.applicationFeeCents),
    0
  );
  const monthLabel = monthStart.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const tasks = await getOwnerTasks(user.id);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-10">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-semibold">To-do</h1>
            <Link href="/dashboard/owner/calendar" className="text-sm underline">
              Full calendar
            </Link>
          </div>
          <OwnerTaskCalendar tasks={tasks} />
        </div>

        <div className="space-y-10">
          <div>
            <h1 className="text-2xl font-semibold mb-1">Business tracker</h1>
            <p className="text-sm text-black/50 dark:text-white/50 mb-4">{monthLabel}</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
                <div className="text-2xl font-semibold">{itemsSold}</div>
                <div className="text-xs text-black/50 dark:text-white/50">Items sold</div>
              </div>
              <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
                <div className="text-2xl font-semibold">{servicesProvided}</div>
                <div className="text-xs text-black/50 dark:text-white/50">
                  Services provided
                </div>
              </div>
              <div className="rounded-lg border border-black/10 dark:border-white/10 p-4">
                <div className="text-2xl font-semibold">{formatPrice(incomeCents)}</div>
                <div className="text-xs text-black/50 dark:text-white/50">Income</div>
              </div>
            </div>
          </div>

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
              <h1 className="text-2xl font-semibold">
                Your listings (
                <Link href="/dashboard/owner/listings?type=item" className="underline">
                  {itemListingCount}
                </Link>
                ) - (
                <Link href="/dashboard/owner/listings?type=service" className="underline">
                  {serviceListingCount}
                </Link>
                )
              </h1>
              <Link
                href="/dashboard/owner/new"
                className="rounded bg-black text-white dark:bg-white dark:text-black px-4 py-2 text-sm"
              >
                New listing
              </Link>
            </div>
            {activeListings.length === 0 ? (
              <p className="text-sm text-black/60 dark:text-white/60">
                You haven&apos;t posted anything yet.
              </p>
            ) : (
              <div>
                <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-2">
                  Recently added
                </h2>
                <ul className="divide-y divide-black/10 dark:divide-white/10">
                  {activeListings.slice(0, 3).map((listing) => (
                    <li key={listing.id} className="py-2 flex items-center justify-between text-sm">
                      <span>{listing.title}</span>
                      <span className="text-black/50 dark:text-white/50">
                        {listing.type === "service" ? "Service" : "Item"} ·{" "}
                        {formatPrice(listing.priceCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-semibold mb-2">Recent orders</h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm mb-4">
              <Link href="/dashboard/owner/orders?status=needs_shipping" className="underline">
                Needs shipping/delivery ASAP ({needsShippingCount})
              </Link>
              <Link href="/dashboard/owner/orders?status=packed" className="underline">
                Packed &amp; ready ({packedCount})
              </Link>
              <Link href="/dashboard/owner/orders?status=shipped" className="underline">
                Shipped ({shippedCount})
              </Link>
            </div>
            {myOrders.length === 0 ? (
              <p className="text-sm text-black/60 dark:text-white/60">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-black/10 dark:divide-white/10">
                {myOrders.map((order) => (
                  <li key={order.id} className="py-3 flex items-center justify-between text-sm">
                    <span>
                      {formatPrice(order.amountCents)}
                      {order.scheduledAt &&
                        ` · ${new Date(order.scheduledAt).toLocaleString()}`}
                    </span>
                    <span className="capitalize">
                      {order.status === "paid" && order.fulfilledAt
                        ? "completed"
                        : order.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
