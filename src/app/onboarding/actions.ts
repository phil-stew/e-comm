"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/auth";

// Shared invite code required to sign up as a seller. Not a cryptographic
// secret — just a gate to keep casual buyers from accidentally becoming owners.
const OWNER_SIGNUP_CODE = "361010";

export async function setRole(role: "buyer" | "owner", formData: FormData) {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");

  if (role === "owner") {
    const code = String(formData.get("code") ?? "").trim();
    if (code !== OWNER_SIGNUP_CODE) {
      throw new Error("Incorrect seller code.");
    }
  }

  const db = getDb();
  await db.update(users).set({ role }).where(eq(users.id, user.id));

  redirect("/dashboard");
}
