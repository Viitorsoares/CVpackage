import { prisma } from "../../lib/prisma.js";
import type { JobInput } from "./jobs.schemas.js";

const LIST_LIMIT = 100;

/** Toda consulta filtra por { id, userId }: ninguém acessa a vaga de outro usuário. */
export const jobsRepository = {
  list: (userId: string) =>
    prisma.jobPosting.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
    }),
  find: (userId: string, id: string) => prisma.jobPosting.findFirst({ where: { id, userId } }),
  create: (userId: string, data: JobInput) => prisma.jobPosting.create({ data: { userId, ...data } }),
  update: (id: string, data: JobInput) => prisma.jobPosting.update({ where: { id }, data }),
  delete: (id: string) => prisma.jobPosting.delete({ where: { id } }),
};
