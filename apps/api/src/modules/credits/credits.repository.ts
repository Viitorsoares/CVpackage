import type { CreditEntryType } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";

/** Cliente de transação do Prisma (o `tx` de `prisma.$transaction`). */
export type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Toda consulta filtra por userId: ninguém vê ou usa o crédito de outro usuário. */
export const creditsRepository = {
  /**
   * Trava a linha do usuário até o fim da transação. Operações de crédito do
   * MESMO usuário passam a rodar uma de cada vez (sem gastar o mesmo saldo duas vezes).
   */
  async lockUser(tx: Tx, userId: string) {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    return rows.length > 0;
  },

  async balance(db: Tx | typeof prisma, userId: string) {
    const { _sum } = await db.creditEntry.aggregate({ where: { userId }, _sum: { amount: true } });
    return _sum.amount ?? 0;
  },

  listEntries: (userId: string, take = 50) =>
    prisma.creditEntry.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, type: true, amount: true, resumeId: true, note: true, createdAt: true },
    }),

  findResumeForUnlock: (tx: Tx, userId: string, resumeId: string) =>
    tx.resume.findFirst({
      where: { id: resumeId, userId },
      select: { id: true, unlock: { select: { id: true } } },
    }),

  createEntry: (
    tx: Tx,
    data: { userId: string; type: CreditEntryType; amount: number; resumeId?: string; note?: string | null },
  ) => tx.creditEntry.create({ data }),

  createUnlock: (tx: Tx, data: { userId: string; resumeId: string; creditEntryId: string }) =>
    tx.resumeUnlock.create({ data }),
};
