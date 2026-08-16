import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders, listings } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";
import ShippingActionButton from "@/components/shipping-action-button";

const STATUS_LABEL = {
  needs_shipping: "Needs shipping",
  packed: "Packed & ready",
  shipped: "Shipped",
} as const;

export default async function OwnerOrdersPage({
  searchParams,
}: PageProps<"/dashboard/owner/orders">) {
  const { status: statusParam } = await searchParams;
  const status =
    statusParam === "packed" || statusParam === "shipped"
      ? statusParam
      : "needs_shipping";

  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");
  if (!user.role) redirect("/onboarding");
  if (user.role !== "owner") redirect("/dashboard/buyer");

  const db = getDb();
  const matchingOrders = await db.query.orders.findMany({
    where: and(
      eq(orders.ownerId, user.id),
      eq(orders.status, "paid"),
      eq(orders.shippingStatus, status)
    ),
    orderBy: desc(orders.createdAt),
  });
  const listingTitles = new Map(
    (
      await Promise.all(
        matchingOrders.map((o) =>
          db.query.listings.findFirst({ where: eq(listings.id, o.listingId) })
        )
      )
    )
      .filter((l): l is NonNullable<typeof l> => !!l)
      .map((l) => [l.id, l.title])
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-semibold">{STATUS_LABEL[status]}</h1>
        <Link href="/dashboard/owner" className="text-sm underline">
          Back to dashboard
        </Link>
      </div>
      <p className="text-sm text-black/50 dark:text-white/50 mb-6">
        {matchingOrders.length} order{matchingOrders.length === 1 ? "" : "s"}
      </p>

      {matchingOrders.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">Nothing here right now.</p>
      ) : (
        <ul className="divide-y divide-black/10 dark:divide-white/10">
          {matchingOrders.map((order) => (
            <li key={order.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {listingTitles.get(order.listingId) ?? "Listing"}
                </div>
                <div className="text-sm text-black/60 dark:text-white/60">
                  {formatPrice(order.amountCents)} ·{" "}
                  {new Date(order.createdAt).toLocaleDateString()}
                </div>
              </div>
              {status === "shipped" ? (
                <span className="text-xs text-black/50 dark:text-white/50 shrink-0">
                  Shipped
                </span>
              ) : (
                <ShippingActionButton orderId={order.id} status={status} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
