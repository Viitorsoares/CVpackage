import type { PaymentStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import type { Tx } from "../credits/credits.repository.js";

type NewPayment = {
  id: string;
  userId: string;
  packageId: string;
  credits: number;
  amountCents: number;
  providerPaymentId: string;
  pixCode: string;
  pixQrBase64: string;
  expiresAt: Date;
};

/** Consultas do usuário filtram { id, userId }; as do webhook usam o id do provedor. */
export const paymentsRepository = {
  create: (data: NewPayment) => prisma.payment.create({ data }),

  findOwned: (userId: string, id: string) => prisma.payment.findFirst({ where: { id, userId } }),

  findById: (id: string) => prisma.payment.findUnique({ where: { id } }),

  findByProviderId: (providerPaymentId: string) => prisma.payment.findUnique({ where: { providerPaymentId } }),

  /** Pix pendente do mesmo pacote que ainda vale por mais um tempo: reaproveita em vez de criar outro. */
  findReusablePending: (userId: string, packageId: string, validUntil: Date) =>
    prisma.payment.findFirst({
      where: { userId, packageId, status: "PENDING", expiresAt: { gt: validUntil } },
      orderBy: { createdAt: "desc" },
    }),

  /** Trava o pagamento até o fim da transação (webhook e consulta da página não creditam em dobro). */
  async lockById(tx: Tx, id: string) {
    await tx.$queryRaw`SELECT id FROM payments WHERE id = ${id}::uuid FOR UPDATE`;
    return tx.payment.findUnique({ where: { id } });
  },

  update: (
    tx: Tx,
    id: string,
    data: { status: PaymentStatus; paidAt?: Date; creditEntryId?: string },
  ) => tx.payment.update({ where: { id }, data }),
};
