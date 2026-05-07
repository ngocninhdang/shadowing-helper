import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function ensureUser() {
  const u = await currentUser();
  if (!u) return null;

  const [existing] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, u.id))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(schema.users)
    .values({
      id: u.id,
      email: u.emailAddresses[0]?.emailAddress ?? null,
      name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
    })
    .returning();

  await db.insert(schema.streaks).values({ userId: u.id }).onConflictDoNothing();

  return created;
}
