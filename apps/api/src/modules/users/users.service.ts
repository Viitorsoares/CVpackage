import { clerkClient } from "@clerk/express";
import type { User } from "../../generated/prisma/client.js";
import { AppError } from "../../lib/app-error.js";
import { usersRepository } from "./users.repository.js";
import { clerkIdSchema, userProfileSchema } from "./users.schemas.js";

/** O que a API usa de um usuário do Clerk para criar ou religar o registro local. */
export type ClerkIdentity = {
  clerkId: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  imageUrl: string | null;
};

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

  return syncUserFromClerk({
    clerkId,
    email: primaryEmail.emailAddress,
    emailVerified: primaryEmail.verification?.status === "verified",
    name: fullName || null,
    imageUrl: clerkUser.imageUrl || null,
  });
}

/**
 * Cria o usuário local ou, se o e-mail já pertence a um registro com outra
 * identidade do Clerk (troca da instância de desenvolvimento para produção, ou
 * conta apagada e criada de novo no Clerk), religa esse registro à identidade nova.
 *
 * Só religa e-mail VERIFICADO pelo Clerk: sem isso, bastaria cadastrar o e-mail
 * de outra pessoa para ficar com a conta, os currículos e os créditos dela.
 */
export async function syncUserFromClerk(identity: ClerkIdentity, attempt = 0): Promise<User> {
  const profile = userProfileSchema.parse({
    clerkId: identity.clerkId,
    email: identity.email,
    name: identity.name,
    imageUrl: identity.imageUrl,
  });

  const sameEmail = await usersRepository.findByEmail(profile.email);
  if (sameEmail && sameEmail.clerkId !== profile.clerkId) {
    if (!identity.emailVerified) {
      throw new AppError(
        409,
        "EMAIL_NOT_VERIFIED",
        "Já existe uma conta com este e-mail. Confirme o e-mail no login para acessá-la.",
      );
    }
    return usersRepository.relinkClerkId(sameEmail.id, profile.clerkId);
  }

  try {
    return await usersRepository.createIfMissing(profile);
  } catch (error) {
    // Dois primeiros acessos simultâneos: o upsert do Prisma não é atômico e o
    // perdedor bate na unicidade. A linha já existe; uma nova rodada a encontra.
    if (isUniqueViolation(error) && attempt === 0) return syncUserFromClerk(identity, 1);
    throw error;
  }
}

function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
