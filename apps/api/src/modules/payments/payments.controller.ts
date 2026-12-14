import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import type { Payment } from "../../generated/prisma/client.js";
import { AppError } from "../../lib/app-error.js";
import { getUserId } from "../../middlewares/current-user.js";
import {
  createPaymentSchema,
  mercadoPagoNotificationSchema,
  paymentIdParamsSchema,
} from "./payments.schemas.js";
import * as service from "./payments.service.js";
import { verifyMercadoPagoSignature } from "./payments.webhook.js";

function paymentDto(payment: Payment) {
  const pending = payment.status === "PENDING";
  return {
    id: payment.id,
    status: payment.status,
    packageId: payment.packageId,
    credits: payment.credits,
    amountCents: payment.amountCents,
    // O código Pix só interessa enquanto dá para pagar.
    pixCode: pending ? payment.pixCode : null,
    pixQrBase64: pending ? payment.pixQrBase64 : null,
    expiresAt: payment.expiresAt,
    paidAt: payment.paidAt,
    createdAt: payment.createdAt,
  };
}

export async function create(req: Request, res: Response) {
  const { packageId } = createPaymentSchema.parse(req.body);
  const payment = await service.createPixPayment(getUserId(res), packageId);
  res.status(201).json({ payment: paymentDto(payment) });
}

export async function get(req: Request, res: Response) {
  const { id } = paymentIdParamsSchema.parse(req.params);
  res.json({ payment: paymentDto(await service.getPaymentForUser(getUserId(res), id)) });
}

/**
 * Webhook público do Mercado Pago. Confere a assinatura e usa só o id do pagamento:
 * a situação real é consultada no provedor (o corpo do aviso não é confiável).
 * Responde 200 para avisos que não nos dizem respeito, para o provedor não repetir.
 */
export async function mercadoPagoWebhook(req: Request, res: Response) {
  if (!env.MP_WEBHOOK_SECRET) {
    throw new AppError(503, "PAYMENTS_UNAVAILABLE", "Webhook de pagamentos não configurado.");
  }

  const parsed = mercadoPagoNotificationSchema.safeParse(req.body ?? {});
  const body = parsed.success ? parsed.data : {};
  const queryId = req.query["data.id"];
  const dataId = typeof queryId === "string" ? queryId : body.data?.id;

  const valid = verifyMercadoPagoSignature({
    secret: env.MP_WEBHOOK_SECRET,
    signatureHeader: req.get("x-signature"),
    requestId: req.get("x-request-id"),
    dataId,
  });
  if (!valid) throw new AppError(401, "INVALID_SIGNATURE", "Assinatura do webhook inválida.");

  const queryType = req.query.type;
  const type = typeof queryType === "string" ? queryType : body.type;
  if (type === "payment" && dataId && /^\d+$/.test(dataId)) {
    await service.handleProviderNotification(dataId);
  }

  res.json({ received: true });
}
