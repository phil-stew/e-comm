"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";

function revalidateOwnerPages() {
  revalidatePath("/dashboard/owner");
  revalidatePath("/dashboard/owner/calendar");
  revalidatePath("/dashboard/owner/orders");
}

// Used for services: marks the booking as done.
export async function markOrderFulfilled(orderId: string) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") throw new Error("Not authorized.");

  const db = getDb();
  const result = await db
    .update(orders)
    .set({ fulfilledAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.ownerId, user.id)))
    .returning({ id: orders.id });

  if (result.length === 0) throw new Error("Order not found.");

  revalidateOwnerPages();
}

export async function markOrderPacked(orderId: string) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") throw new Error("Not authorized.");

  const db = getDb();
  const result = await db
    .update(orders)
    .set({ shippingStatus: "packed" })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.ownerId, user.id),
        eq(orders.shippingStatus, "needs_shipping")
      )
    )
    .returning({ id: orders.id });

  if (result.length === 0) throw new Error("Order not found.");

  revalidateOwnerPages();
}

export async function markOrderShipped(orderId: string) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") throw new Error("Not authorized.");

  const db = getDb();
  const result = await db
    .update(orders)
    .set({ shippingStatus: "shipped", fulfilledAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.ownerId, user.id)))
    .returning({ id: orders.id });

  if (result.length === 0) throw new Error("Order not found.");

  revalidateOwnerPages();
}
