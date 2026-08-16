"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";

export async function setRole(role: "buyer" | "owner") {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");

  const db = getDb();
  await db.update(users).set({ role }).where(eq(users.id, user.id));

  redirect("/dashboard");
}
