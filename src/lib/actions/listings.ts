"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { put } from "@vercel/blob";
import { getDb } from "@/lib/db";
import {
  listings,
  serviceHours,
  serviceBlockedDates,
  type ListingType,
} from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/categories";
import { HH_MM, timeToMinutes, type WeeklyHour } from "@/lib/weekly-hours";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseBasics(formData: FormData, type: ListingType) {
  const category = String(formData.get("category") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price"));
  const durationMinutes = formData.get("durationMinutes")
    ? Number(formData.get("durationMinutes"))
    : null;
  const stockQuantity = formData.get("stockQuantity")
    ? Number(formData.get("stockQuantity"))
    : null;
  const image = formData.get("image") as File | null;

  if (!title || !description || !Number.isFinite(price) || price <= 0) {
    throw new Error("Please fill in all required fields with valid values.");
  }
  if (!CATEGORY_SLUGS.includes(category as CategorySlug)) {
    throw new Error("Please choose a category.");
  }
  if (type === "service" && (!durationMinutes || durationMinutes <= 0)) {
    throw new Error("Services need a duration in minutes.");
  }
  if (
    type === "item" &&
    (stockQuantity === null || !Number.isInteger(stockQuantity) || stockQuantity < 0)
  ) {
    throw new Error("Please enter how many are in stock.");
  }

  return {
    category: category as CategorySlug,
    title,
    description,
    priceCents: Math.round(price * 100),
    durationMinutes: type === "service" ? durationMinutes : null,
    stockQuantity: type === "item" ? stockQuantity : null,
    image,
  };
}

function parseWeeklyHours(formData: FormData): WeeklyHour[] {
  let weeklyHours: WeeklyHour[] = [];
  try {
    weeklyHours = JSON.parse(String(formData.get("weeklyHours") ?? "[]"));
  } catch {
    weeklyHours = [];
  }
  const valid = weeklyHours.every(
    (h) =>
      Number.isInteger(h.dayOfWeek) &&
      h.dayOfWeek >= 0 &&
      h.dayOfWeek <= 6 &&
      HH_MM.test(h.startTime) &&
      HH_MM.test(h.endTime) &&
      timeToMinutes(h.startTime) < timeToMinutes(h.endTime)
  );
  if (weeklyHours.length === 0 || !valid) {
    throw new Error("Set at least one day's hours (start time before end time).");
  }
  return weeklyHours;
}

function parseBlockedDates(formData: FormData): string[] {
  try {
    const parsed = JSON.parse(String(formData.get("blockedDates") ?? "[]"));
    return Array.isArray(parsed) ? parsed.filter((d) => ISO_DATE.test(d)) : [];
  } catch {
    return [];
  }
}

async function uploadImageIfPresent(image: File | null) {
  if (!image || image.size === 0) return null;
  const blob = await put(`listings/${crypto.randomUUID()}-${image.name}`, image, {
    access: "public",
  });
  return blob.url;
}

// Core creation logic, no redirect — used directly by bulk-add flows that
// need to insert several listings before navigating away themselves.
export async function createListingItem(formData: FormData): Promise<{ id: string }> {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") throw new Error("Not authorized.");

  const type: ListingType = formData.get("type") === "service" ? "service" : "item";
  const basics = parseBasics(formData, type);
  const weeklyHours = type === "service" ? parseWeeklyHours(formData) : [];
  const blockedDates = type === "service" ? parseBlockedDates(formData) : [];
  const imageUrl = await uploadImageIfPresent(basics.image);

  const db = getDb();
  const [listing] = await db
    .insert(listings)
    .values({
      ownerId: user.id,
      type,
      category: basics.category,
      title: basics.title,
      description: basics.description,
      priceCents: basics.priceCents,
      durationMinutes: basics.durationMinutes,
      stockQuantity: basics.stockQuantity,
      imageUrl,
    })
    .returning();

  if (type === "service" && weeklyHours.length > 0) {
    await db.insert(serviceHours).values(
      weeklyHours.map((h) => ({
        listingId: listing.id,
        dayOfWeek: h.dayOfWeek,
        startTime: h.startTime,
        endTime: h.endTime,
      }))
    );
  }

  if (type === "service" && blockedDates.length > 0) {
    await db.insert(serviceBlockedDates).values(
      blockedDates.map((date) => ({
        listingId: listing.id,
        date,
      }))
    );
  }

  revalidatePath("/dashboard/owner");
  revalidatePath("/");

  return { id: listing.id };
}

export async function createListing(formData: FormData) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") redirect("/dashboard");

  await createListingItem(formData);
  redirect("/dashboard/owner");
}

export async function updateListing(listingId: string, formData: FormData) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") redirect("/dashboard");

  const db = getDb();
  const listing = await db.query.listings.findFirst({
    where: eq(listings.id, listingId),
  });
  if (!listing || listing.ownerId !== user.id) {
    throw new Error("Listing not found.");
  }

  const basics = parseBasics(formData, listing.type);
  const weeklyHours = listing.type === "service" ? parseWeeklyHours(formData) : [];
  const blockedDates = listing.type === "service" ? parseBlockedDates(formData) : [];
  const uploadedUrl = await uploadImageIfPresent(basics.image);

  await db
    .update(listings)
    .set({
      category: basics.category,
      title: basics.title,
      description: basics.description,
      priceCents: basics.priceCents,
      durationMinutes: basics.durationMinutes,
      stockQuantity: basics.stockQuantity,
      imageUrl: uploadedUrl ?? listing.imageUrl,
    })
    .where(eq(listings.id, listingId));

  if (listing.type === "service") {
    await db.delete(serviceHours).where(eq(serviceHours.listingId, listingId));
    if (weeklyHours.length > 0) {
      await db.insert(serviceHours).values(
        weeklyHours.map((h) => ({
          listingId,
          dayOfWeek: h.dayOfWeek,
          startTime: h.startTime,
          endTime: h.endTime,
        }))
      );
    }

    await db
      .delete(serviceBlockedDates)
      .where(eq(serviceBlockedDates.listingId, listingId));
    if (blockedDates.length > 0) {
      await db.insert(serviceBlockedDates).values(
        blockedDates.map((date) => ({
          listingId,
          date,
        }))
      );
    }
  }

  revalidatePath("/dashboard/owner");
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/");
  redirect("/dashboard/owner");
}

// Soft-delete: orders reference listings, so the row has to stick around for
// order history — this just unpublishes it everywhere it's shown.
export async function deleteListing(listingId: string) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") throw new Error("Not authorized.");

  const db = getDb();
  const result = await db
    .update(listings)
    .set({ active: false })
    .where(and(eq(listings.id, listingId), eq(listings.ownerId, user.id)))
    .returning({ id: listings.id });

  if (result.length === 0) throw new Error("Listing not found.");

  revalidatePath("/dashboard/owner");
  revalidatePath("/dashboard/owner/listings");
  revalidatePath("/");
}
