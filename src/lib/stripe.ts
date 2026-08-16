import "server-only";
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Platform takes a 10% fee on every order, rest goes to the seller's connected account.
export const PLATFORM_FEE_BPS = 1000;

export function applicationFeeCents(amountCents: number) {
  return Math.round((amountCents * PLATFORM_FEE_BPS) / 10000);
}
