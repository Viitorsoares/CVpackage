import { prisma } from "../../lib/prisma.js";
import type { StoredReview } from "./resumes.review.js";
import type { Requirement, ResumeContent } from "./resumes.schemas.js";

type NewResume = {
  userId: string;
  jobPostingId: string;
  language: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  content: ResumeContent;
  requirements: Requirement[];
};

/** Traz junto se o currículo já foi liberado para download. */
const withUnlock = { unlock: { select: { id: true } } } as const;

/** Toda consulta filtra por { id, userId }: ninguém acessa o currículo de outro usuário. */
export const resumesRepository = {
  create: (data: NewResume) => prisma.resume.create({ data, include: withUnlock }),
  find: (userId: string, id: string) =>
    prisma.resume.findFirst({ where: { id, userId }, include: withUnlock }),
  listByJob: (userId: string, jobPostingId: string) =>
    prisma.resume.findMany({
      where: { userId, jobPostingId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, language: true, createdAt: true, updatedAt: true, ...withUnlock },
    }),
  updateContent: (id: string, content: ResumeContent) =>
    prisma.resume.update({ where: { id }, data: { content }, include: withUnlock }),
  saveReview: (id: string, aiReview: StoredReview) =>
    prisma.resume.update({ where: { id }, data: { aiReview }, include: withUnlock }),
  delete: (id: string) => prisma.resume.delete({ where: { id } }),
};
