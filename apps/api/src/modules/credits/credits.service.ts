import type { CreditEntryType } from "../../generated/prisma/client.js";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { CREDIT_PACKAGES } from "./credits.packages.js";
import { creditsRepository as repo } from "./credits.repository.js";

/** Custo para liberar o download de um currículo inteiro. */
export const UNLOCK_COST = 1;

export async function getWallet(userId: string) {
  const [balance, entries] = await Promise.all([repo.balance(prisma, userId), repo.listEntries(userId)]);
  return { balance, entries, packages: CREDIT_PACKAGES };
}

export const getBalance = (userId: string) => repo.balance(prisma, userId);

/**
 * Libera o download de um currículo, cobrando UNLOCK_COST uma única vez.
 * Tudo numa transação com a linha do usuário travada:
 *  - currículo já liberado → não cobra de novo (idempotente);
 *  - saldo insuficiente → 402;
 *  - duas requisições simultâneas → a segunda espera a primeira e vê o resultado dela.
 */
export async function unlockResume(userId: string, resumeId: string) {
  return prisma.$transaction(async (tx) => {
    if (!(await repo.lockUser(tx, userId))) {
      throw new AppError(404, "NOT_FOUND", "Usuário não encontrado.");
    }

    const resume = await repo.findResumeForUnlock(tx, userId, resumeId);
    if (!resume) throw new AppError(404, "NOT_FOUND", "Currículo não encontrado.");

    const balance = await repo.balance(tx, userId);
    if (resume.unlock) return { charged: false, balance };

    if (balance < UNLOCK_COST) {
      throw new AppError(402, "INSUFFICIENT_CREDITS", "Você não tem créditos suficientes para liberar este currículo.");
    }

    const entry = await repo.createEntry(tx, {
      userId,
      type: "USAGE",
      amount: -UNLOCK_COST,
      resumeId,
      note: "Liberação de currículo",
    });
    await repo.createUnlock(tx, { userId, resumeId, creditEntryId: entry.id });

    return { charged: true, balance: balance - UNLOCK_COST };
  });
}

/**
 * Lança créditos (compra, ajuste manual ou estorno). Débitos manuais não podem
 * deixar o saldo negativo. Usado pelo script de concessão e, no futuro, pelo Pix.
 */
export async function addCredits(
  userId: string,
  input: { type: Exclude<CreditEntryType, "USAGE">; amount: number; note?: string | null },
) {
  if (!Number.isInteger(input.amount) || input.amount === 0) {
    throw new AppError(400, "INVALID_AMOUNT", "A quantidade deve ser um número inteiro diferente de zero.");
  }
  if (input.type !== "ADJUSTMENT" && input.amount < 0) {
    throw new AppError(400, "INVALID_AMOUNT", "Compras e estornos precisam ter quantidade positiva.");
  }

  return prisma.$transaction(async (tx) => {
    if (!(await repo.lockUser(tx, userId))) {
      throw new AppError(404, "NOT_FOUND", "Usuário não encontrado.");
    }
    const balance = await repo.balance(tx, userId);
    if (balance + input.amount < 0) {
      throw new AppError(422, "NEGATIVE_BALANCE", `O saldo ficaria negativo (saldo atual: ${balance}).`);
    }
    const entry = await repo.createEntry(tx, { userId, ...input });
    return { entry, balance: balance + input.amount };
  });
}
