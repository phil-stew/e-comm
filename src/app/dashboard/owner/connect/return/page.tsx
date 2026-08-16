import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

export default async function ConnectReturnPage() {
  const user = await getOrCreateUser();
  if (!user || !user.stripeAccountId) redirect("/dashboard/owner");

  const account = await stripe.accounts.retrieve(user.stripeAccountId);
  const db = getDb();
  await db
    .update(users)
    .set({ stripeChargesEnabled: account.charges_enabled })
    .where(eq(users.id, user.id));

  redirect("/dashboard/owner");
}
