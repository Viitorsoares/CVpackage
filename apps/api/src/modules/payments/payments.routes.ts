import { Router } from "express";
import { burstLimit } from "../../middlewares/burst-limit.js";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./payments.controller.js";

// Montado em /api. requireUser por rota, para não interceptar outras rotas de /api.
export const paymentsRouter = Router();

paymentsRouter.post(
  "/payments",
  requireUser,
  burstLimit({ max: 5, windowMs: 60_000, message: "Muitas cobranças seguidas. Aguarde um instante e tente de novo." }),
  controller.create,
);
paymentsRouter.get("/payments/:id", requireUser, controller.get);

/** Rota PÚBLICA (sem Clerk): quem chama é o Mercado Pago. A segurança é a assinatura. */
export const paymentsWebhookRouter = Router();
paymentsWebhookRouter.post("/webhooks/mercadopago", controller.mercadoPagoWebhook);
