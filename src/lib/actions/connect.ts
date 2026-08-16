"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

async function baseUrl() {
  const h = await headers();
  const host = h.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

// Creates (if needed) the seller's Stripe Express connected account and
// sends them to Stripe's hosted onboarding so payouts can be enabled.
export async function startConnectOnboarding() {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") redirect("/dashboard");

  const db = getDb();
  let stripeAccountId = user.stripeAccountId;

  if (!stripeAccountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: user.email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });
    stripeAccountId = account.id;
    await db
      .update(users)
      .set({ stripeAccountId })
      .where(eq(users.id, user.id));
  }

  const base = await baseUrl();
  const accountLink = await stripe.accountLinks.create({
    account: stripeAccountId,
    refresh_url: `${base}/dashboard/owner/connect/refresh`,
    return_url: `${base}/dashboard/owner/connect/return`,
    type: "account_onboarding",
  });

  redirect(accountLink.url);
}
