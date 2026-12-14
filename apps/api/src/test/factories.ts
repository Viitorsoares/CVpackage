import { randomUUID } from "node:crypto";
import { prisma } from "../lib/prisma.js";

/** Cria um usuário isolado (com uma vaga) para o teste. Apague com `deleteUsers`. */
export async function createTestUser() {
  const tag = randomUUID();
  const user = await prisma.user.create({
    data: { clerkId: `user_test_${tag}`, email: `teste-${tag}@exemplo.test` },
  });
  const job = await prisma.jobPosting.create({
    data: { userId: user.id, title: "Dev", company: "ACME", description: "Vaga de teste para os créditos." },
  });
  return { user, job };
}

export function createTestResume(
  userId: string,
  jobPostingId: string,
  { content = {}, language = "pt" }: { content?: object; language?: string } = {},
) {
  return prisma.resume.create({
    data: {
      userId,
      jobPostingId,
      language,
      model: "teste",
      inputTokens: 0,
      outputTokens: 0,
      content,
      requirements: [],
    },
  });
}

export async function deleteUsers(ids: string[]) {
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

/**
 * Abre várias conexões do pool ANTES de um teste de concorrência. Sem isso, só a primeira
 * transação tem conexão pronta e as outras chegam depois que ela terminou: a disputa
 * nunca acontece e o teste passaria mesmo sem a trava.
 */
export async function warmPool(connections = 10) {
  await Promise.all(
    Array.from({ length: connections }, () => prisma.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.05)`),
  );
}
