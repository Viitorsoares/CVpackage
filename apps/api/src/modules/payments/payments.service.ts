import { randomUUID } from "node:crypto";
import type { Payment } from "../../generated/prisma/client.js";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { findPackage } from "../credits/credits.packages.js";
import { creditsRepository } from "../credits/credits.repository.js";
import { usersRepository } from "../users/users.repository.js";
import { getPixProvider, type ProviderPayment } from "./payments.provider.js";
import { paymentsRepository as repo } from "./payments.repository.js";

/** Validade do Pix (decisão do dono do produto). */
export const PIX_TTL_MS = 30 * 60_000;
/** Reaproveita um Pix pendente do mesmo pacote se ainda faltar pelo menos isto para expirar. */
const REUSE_MIN_REMAINING_MS = 5 * 60_000;

/**
 * Cria a cobrança Pix de um pacote. O preço vem SEMPRE de credits.packages.ts;
 * o cliente só escolhe o pacote. Só o e-mail do usuário vai ao Mercado Pago (exigido).
 */
export async function createPixPayment(userId: string, packageId: string) {
  const pack = findPackage(packageId);
  if (!pack) throw new AppError(400, "INVALID_PACKAGE", "Pacote de créditos inválido.");

  const reusable = await repo.findReusablePending(userId, pack.id, new Date(Date.now() + REUSE_MIN_REMAINING_MS));
  if (reusable) return reusable;

  const user = await usersRepository.findById(userId);
  if (!user) throw new AppError(404, "NOT_FOUND", "Usuário não encontrado.");

  const id = randomUUID();
  const pix = await getPixProvider().createPix({
    paymentId: id,
    amountCents: pack.priceCents,
    description: `CVpackage - ${pack.credits} créditos`,
    payerEmail: user.email,
    expiresAt: new Date(Date.now() + PIX_TTL_MS),
  });

  return repo.create({
    id,
    userId,
    packageId: pack.id,
    credits: pack.credits,
    amountCents: pack.priceCents,
    providerPaymentId: pix.providerPaymentId,
    pixCode: pix.pixCode,
    pixQrBase64: pix.pixQrBase64,
    expiresAt: pix.expiresAt,
  });
}

/**
 * Pagamento do usuário. Enquanto pendente, consulta o Mercado Pago a cada chamada:
 * é o que confirma o Pix quando o webhook não chega (ex.: API em localhost).
 */
export async function getPaymentForUser(userId: string, id: string) {
  const payment = await repo.findOwned(userId, id);
  if (!payment) throw new AppError(404, "NOT_FOUND", "Pagamento não encontrado.");
  if (payment.status !== "PENDING") return payment;

  try {
    return await syncPayment(payment);
  } catch (error) {
    // Falha temporária do provedor não deve quebrar a página: mostra o último estado conhecido.
    console.error("Falha ao consultar o pagamento no provedor:", error);
    return payment;
  }
}

/** Aviso do webhook: só o id do provedor é aproveitado; os dados vêm da consulta ao provedor. */
export async function handleProviderNotification(providerPaymentId: string) {
  const payment = await repo.findByProviderId(providerPaymentId);
  if (!payment) return null; // Não é nosso (ou ainda não foi gravado): ignora.
  return syncPayment(payment);
}

async function syncPayment(payment: Payment) {
  const remote = await getPixProvider().getPayment(payment.providerPaymentId);
  return applyProviderPayment(payment.id, remote);
}

/**
 * Aplica a situação do provedor ao pagamento, com o pagamento travado:
 * aprovado (e com valor e referência conferidos) → lança os créditos UMA vez.
 */
export async function applyProviderPayment(paymentId: string, remote: ProviderPayment, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const payment = await repo.lockById(tx, paymentId);
    if (!payment) throw new AppError(404, "NOT_FOUND", "Pagamento não encontrado.");

    if (
      remote.providerPaymentId !== payment.providerPaymentId ||
      (remote.externalReference !== null && remote.externalReference !== payment.id)
    ) {
      console.error(`Pagamento ${payment.id}: dados do provedor não correspondem; nada foi alterado.`);
      return payment;
    }

    if (payment.creditEntryId) {
      // Já creditado. Estorno no provedor exige revisão manual (os créditos podem ter sido usados).
      if (remote.status === "refunded" && payment.status !== "REFUNDED") {
        console.warn(`Pagamento ${payment.id} estornado no provedor: revise e remova os créditos com credits:grant.`);
        return repo.update(tx, payment.id, { status: "REFUNDED" });
      }
      return payment;
    }

    switch (remote.status) {
      case "approved": {
        if (remote.amountCents !== payment.amountCents) {
          console.error(
            `Pagamento ${payment.id}: valor pago (${remote.amountCents}) difere do pacote (${payment.amountCents}). Revisão manual.`,
          );
          return payment;
        }
        const entry = await creditsRepository.createEntry(tx, {
          userId: payment.userId,
          type: "PURCHASE",
          amount: payment.credits,
          note: `Compra via Pix: ${payment.credits} créditos`,
        });
        return repo.update(tx, payment.id, { status: "APPROVED", paidAt: now, creditEntryId: entry.id });
      }
      case "cancelled":
        return repo.update(tx, payment.id, { status: now > payment.expiresAt ? "EXPIRED" : "CANCELLED" });
      case "rejected":
        return repo.update(tx, payment.id, { status: "REJECTED" });
      case "refunded":
        return repo.update(tx, payment.id, { status: "REFUNDED" });
      case "pending":
        return payment;
    }
  });
}
