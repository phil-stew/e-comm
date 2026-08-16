"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings, orders, serviceHours, serviceBlockedDates, users } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { stripe, applicationFeeCents } from "@/lib/stripe";
import { isTimeInRange } from "@/lib/weekly-hours";

async function baseUrl() {
  const h = await headers();
  const host = h.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function startCheckout(formData: FormData) {
  const listingId = String(formData.get("listingId"));
  const scheduledAtRaw = formData.get("scheduledAt");

  const buyer = await getOrCreateUser();
  if (!buyer) redirect("/sign-in");
  if (!buyer.role) redirect("/onboarding");
  if (buyer.role !== "buyer") {
    throw new Error("Seller accounts can't make purchases.");
  }

  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
  });
  if (!listing || !listing.active) throw new Error("Listing not found.");

  const owner = await db.query.users.findFirst({
    where: eq(users.id, listing.ownerId),
  });
  if (!owner?.stripeAccountId || !owner.stripeChargesEnabled) {
    throw new Error("This seller hasn't finished setting up payouts yet.");
  }

  if (listing.type === "item" && listing.stockQuantity !== null && listing.stockQuantity <= 0) {
    throw new Error("This item is out of stock.");
  }

  let scheduledAt: Date | null = null;
  if (listing.type === "service") {
    if (!scheduledAtRaw) throw new Error("Please pick a date and time.");
    scheduledAt = new Date(String(scheduledAtRaw));
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() < Date.now()) {
      throw new Error("Please pick a valid future date and time.");
    }
    const pickedTime = `${String(scheduledAt.getHours()).padStart(2, "0")}:${String(
      scheduledAt.getMinutes()
    ).padStart(2, "0")}`;

    const dateOnly = scheduledAt.toISOString().slice(0, 10);
    const dayOfWeek = scheduledAt.getDay();
    const [hoursForDay, existingOrders, blockedDate] = await Promise.all([
      db.query.serviceHours.findFirst({
        where: and(
          eq(serviceHours.listingId, listing.id),
          eq(serviceHours.dayOfWeek, dayOfWeek)
        ),
      }),
      db.query.orders.findMany({
        where: and(eq(orders.listingId, listing.id), ne(orders.status, "cancelled")),
      }),
      db.query.serviceBlockedDates.findFirst({
        where: and(
          eq(serviceBlockedDates.listingId, listing.id),
          eq(serviceBlockedDates.date, dateOnly)
        ),
      }),
    ]);
    if (!hoursForDay || blockedDate) {
      throw new Error("This date isn't available for this service.");
    }
    if (!isTimeInRange(pickedTime, hoursForDay.startTime, hoursForDay.endTime)) {
      throw new Error("Please pick a time within the seller's available hours.");
    }
    const isTaken = existingOrders.some(
      (o) => o.scheduledAt && o.scheduledAt.toISOString().slice(0, 10) === dateOnly
    );
    if (isTaken) {
      throw new Error("This date was just booked by someone else. Please pick another.");
    }
  }

  const feeCents = applicationFeeCents(listing.priceCents);

  const [order] = await db
    .insert(orders)
    .values({
      listingId: listing.id,
      buyerId: buyer.id,
      ownerId: owner.id,
      amountCents: listing.priceCents,
      applicationFeeCents: feeCents,
      scheduledAt,
    })
    .returning();

  const base = await baseUrl();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "cad",
          product_data: { name: listing.title, description: listing.description },
          unit_amount: listing.priceCents,
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      application_fee_amount: feeCents,
      transfer_data: { destination: owner.stripeAccountId },
    },
    metadata: { orderId: order.id },
    success_url: `${base}/orders/${order.id}?success=1`,
    cancel_url: `${base}/listings/${listing.id}`,
  });

  await db
    .update(orders)
    .set({ stripeCheckoutSessionId: session.id })
    .where(eq(orders.id, order.id));

  redirect(session.url!);
}
