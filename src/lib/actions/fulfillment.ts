"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";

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

  revalidatePath("/dashboard/owner");
}
