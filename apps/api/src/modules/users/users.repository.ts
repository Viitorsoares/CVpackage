import { prisma } from "../../lib/prisma.js";
import type { UserProfile } from "./users.schemas.js";

export const usersRepository = {
  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  findByClerkId(clerkId: string) {
    return prisma.user.findUnique({ where: { clerkId } });
  },

  /** Idempotente: duas primeiras requisições simultâneas não duplicam o usuário. */
  createIfMissing(profile: UserProfile) {
    return prisma.user.upsert({
      where: { clerkId: profile.clerkId },
      create: profile,
      update: {},
    });
  },
};
