"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import { getDb } from "@/lib/db";
import { listings, serviceAvailability } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/categories";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function createListing(formData: FormData) {
  const user = await getOrCreateUser();
  if (!user || user.role !== "owner") redirect("/dashboard");

  const type = formData.get("type") === "service" ? "service" : "item";
  const category = String(formData.get("category") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price"));
  const durationMinutes = formData.get("durationMinutes")
    ? Number(formData.get("durationMinutes"))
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

  const availabilityDates = String(formData.get("availability") ?? "")
    .split(",")
    .map((d) => d.trim())
    .filter((d) => ISO_DATE.test(d));

  if (type === "service" && availabilityDates.length === 0) {
    throw new Error("Select at least one available date.");
  }

  let imageUrl: string | null = null;
  if (image && image.size > 0) {
    const blob = await put(`listings/${crypto.randomUUID()}-${image.name}`, image, {
      access: "public",
    });
    imageUrl = blob.url;
  }

  const db = getDb();
  const [listing] = await db
    .insert(listings)
    .values({
      ownerId: user.id,
      type,
      category: category as CategorySlug,
      title,
      description,
      priceCents: Math.round(price * 100),
      durationMinutes: type === "service" ? durationMinutes : null,
      imageUrl,
    })
    .returning();

  if (type === "service" && availabilityDates.length > 0) {
    await db.insert(serviceAvailability).values(
      availabilityDates.map((date) => ({
        listingId: listing.id,
        date,
      }))
    );
  }

  revalidatePath("/dashboard/owner");
  revalidatePath("/");
  redirect("/dashboard/owner");
}
