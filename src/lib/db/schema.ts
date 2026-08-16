import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  date,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { CATEGORY_SLUGS } from "../categories";

export const roleEnum = pgEnum("role", ["buyer", "owner"]);
export const listingTypeEnum = pgEnum("listing_type", ["item", "service"]);
export type ListingType = (typeof listingTypeEnum.enumValues)[number];
export const categoryEnum = pgEnum("category", CATEGORY_SLUGS);
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "cancelled",
]);
// Item-order fulfillment pipeline. Null for service orders (those just use fulfilledAt).
export const shippingStatusEnum = pgEnum("shipping_status", [
  "needs_shipping",
  "packed",
  "shipped",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  role: roleEnum("role"),
  stripeAccountId: text("stripe_account_id"),
  stripeChargesEnabled: boolean("stripe_charges_enabled")
    .notNull()
    .default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const listings = pgTable("listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  type: listingTypeEnum("type").notNull(),
  category: categoryEnum("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priceCents: integer("price_cents").notNull(),
  imageUrl: text("image_url"),
  durationMinutes: integer("duration_minutes"),
  stockQuantity: integer("stock_quantity"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Recurring weekly availability, e.g. Monday 12:00-24:00, Tuesday 08:00-12:00.
// No row for a weekday means the service isn't offered that day.
export const serviceHours = pgTable(
  "service_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id),
    // 0 = Sunday ... 6 = Saturday, matching JS Date#getDay().
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: text("start_time").notNull(), // "HH:mm"
    endTime: text("end_time").notNull(), // "HH:mm", "24:00" allowed to mean midnight
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique().on(table.listingId, table.dayOfWeek)]
);

// Specific dates the owner has manually turned off, overriding the weekly pattern.
export const serviceBlockedDates = pgTable(
  "service_blocked_dates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id),
    date: date("date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique().on(table.listingId, table.date)]
);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  listingId: uuid("listing_id")
    .notNull()
    .references(() => listings.id),
  buyerId: uuid("buyer_id")
    .notNull()
    .references(() => users.id),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  amountCents: integer("amount_cents").notNull(),
  applicationFeeCents: integer("application_fee_cents").notNull(),
  status: orderStatusEnum("status").notNull().default("pending"),
  scheduledAt: timestamp("scheduled_at"),
  fulfilledAt: timestamp("fulfilled_at"),
  shippingStatus: shippingStatusEnum("shipping_status"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
