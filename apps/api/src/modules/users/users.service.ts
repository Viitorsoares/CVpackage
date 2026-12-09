import { clerkClient } from "@clerk/express";
import { AppError } from "../../lib/app-error.js";
import { usersRepository } from "./users.repository.js";
import { clerkIdSchema, userProfileSchema } from "./users.schemas.js";

/**
 * Sincronização "preguiçosa": o primeiro acesso autenticado cria o registro
 * local a partir do Clerk; os seguintes leem apenas do PostgreSQL.
 */
export async function getOrCreateCurrentUser(rawClerkId: string) {
  const clerkId = clerkIdSchema.parse(rawClerkId);

  const existing = await usersRepository.findByClerkId(clerkId);
  if (existing) return existing;

  const clerkUser = await clerkClient.users.getUser(clerkId);
  const primaryEmail = clerkUser.emailAddresses.find(
    (item) => item.id === clerkUser.primaryEmailAddressId,
  );
  if (!primaryEmail) {
    throw new AppError(422, "EMAIL_REQUIRED", "A conta não possui e-mail principal.");
  }

  const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ");

  const profile = userProfileSchema.parse({
    clerkId,
    email: primaryEmail.emailAddress,
    name: fullName || null,
    imageUrl: clerkUser.imageUrl || null,
  });

  return usersRepository.createIfMissing(profile);
}
