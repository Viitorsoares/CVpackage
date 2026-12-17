import { prisma } from "../../lib/prisma.js";
import type { UserProfile } from "./users.schemas.js";

export const usersRepository = {
  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  findByClerkId(clerkId: string) {
    return prisma.user.findUnique({ where: { clerkId } });
  },

  /** E-mails são gravados em minúsculas (userProfileSchema). */
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  /** Idempotente: duas primeiras requisições simultâneas não duplicam o usuário. */
  createIfMissing(profile: UserProfile) {
    return prisma.user.upsert({
      where: { clerkId: profile.clerkId },
      create: profile,
      update: {},
    });
  },

  /** Liga um usuário existente a outra identidade do Clerk, mantendo todos os dados dele. */
  relinkClerkId(id: string, clerkId: string) {
    return prisma.user.update({ where: { id }, data: { clerkId } });
  },
};
