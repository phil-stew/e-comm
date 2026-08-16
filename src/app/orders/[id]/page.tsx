import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { orders, listings } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { formatPrice } from "@/lib/currency";

export default async function OrderPage({
  params,
}: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");

  const db = getDb();
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id) });
  if (!order || order.buyerId !== user.id) notFound();

  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, order.listingId),
  });

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold mb-2">
        {order.status === "paid" ? "Order confirmed" : "Payment processing"}
      </h1>
      <p className="text-black/60 dark:text-white/60 mb-6">
        {listing?.title} · {formatPrice(order.amountCents)}
        {order.scheduledAt && (
          <>
            <br />
            {new Date(order.scheduledAt).toLocaleString()}
          </>
        )}
      </p>
      <p className="text-sm text-black/50 dark:text-white/50">
        {order.status === "paid"
          ? "The seller has been notified."
          : "This will update automatically once Stripe confirms payment."}
      </p>
    </div>
  );
}
