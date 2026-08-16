import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings, orders } from "@/lib/db/schema";
import type { OwnerTask } from "@/components/owner-task-calendar";

export async function getOwnerTasks(ownerId: string): Promise<OwnerTask[]> {
  const db = getDb();
  const [myListings, paidOrders] = await Promise.all([
    db.query.listings.findMany({ where: eq(listings.ownerId, ownerId) }),
    db.query.orders.findMany({
      where: and(eq(orders.ownerId, ownerId), eq(orders.status, "paid")),
    }),
  ]);
  const listingById = new Map(myListings.map((l) => [l.id, l]));

  return paidOrders
    .filter((o) => !o.fulfilledAt)
    .map((o) => {
      const listing = listingById.get(o.listingId);
      return {
        orderId: o.id,
        title: listing?.title ?? "Listing",
        type: listing?.type ?? "item",
        date: o.scheduledAt ? o.scheduledAt.toISOString().slice(0, 10) : null,
        amountCents: o.amountCents,
        shippingStatus: o.shippingStatus,
      };
    });
}
