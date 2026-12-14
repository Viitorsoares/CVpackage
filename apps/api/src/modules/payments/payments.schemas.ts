import { z } from "zod";
import { CREDIT_PACKAGES } from "../credits/credits.packages.js";

const packageIds = CREDIT_PACKAGES.map((pack) => pack.id) as [string, ...string[]];

export const createPaymentSchema = z.object({
  packageId: z.enum(packageIds, { error: "Pacote de créditos inválido." }),
});

export const paymentIdParamsSchema = z.object({ id: z.uuid() });

/** Corpo do aviso do Mercado Pago: só nos interessa o id do pagamento. */
export const mercadoPagoNotificationSchema = z.object({
  type: z.string().optional(),
  action: z.string().optional(),
  data: z.object({ id: z.union([z.string(), z.number()]).transform(String) }).optional(),
});
