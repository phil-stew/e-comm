import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings, orders } from "@/lib/db/schema";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const body = await req.text();

  let event;
  if (secret && signature) {
    try {
      event = stripe.webhooks.constructEvent(body, signature, secret);
    } catch {
      return new Response("Invalid signature", { status: 400 });
    }
  } else {
    // No webhook secret configured yet (e.g. local dev without `stripe listen`).
    event = JSON.parse(body);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as {
      metadata?: { orderId?: string };
      payment_intent?: string;
    };
    const orderId = session.metadata?.orderId;
    if (orderId) {
      const db = getDb();
      const [order] = await db
        .update(orders)
        .set({
          status: "paid",
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
        })
        .where(eq(orders.id, orderId))
        .returning({ listingId: orders.listingId });

      if (order) {
        const listing = await db.query.listings.findFirst({
          where: eq(listings.id, order.listingId),
        });

        if (listing?.type === "item") {
          // Never go below zero even if the webhook somehow fires twice for the same order.
          await db
            .update(listings)
            .set({ stockQuantity: sql`greatest(${listings.stockQuantity} - 1, 0)` })
            .where(eq(listings.id, order.listingId));

          await db
            .update(orders)
            .set({ shippingStatus: "needs_shipping" })
            .where(eq(orders.id, orderId));
        }
      }
    }
  }

  return new Response("ok", { status: 200 });
}
