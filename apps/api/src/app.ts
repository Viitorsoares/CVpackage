import "./config/zod.js";
import { clerkMiddleware } from "@clerk/express";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error-handler.js";
import { creditsRouter } from "./modules/credits/credits.routes.js";
import { jobsRouter } from "./modules/jobs/jobs.routes.js";
import { paymentsRouter, paymentsWebhookRouter } from "./modules/payments/payments.routes.js";
import { profileRouter } from "./modules/profile/profile.routes.js";
import { resumesRouter } from "./modules/resumes/resumes.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, methods: ["GET", "POST", "PUT", "DELETE"] }));
  app.use(express.json({ limit: "100kb" }));

  // Rota pública, sem autenticação nem banco (usada por monitoramento).
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Webhook do Mercado Pago: público, antes do Clerk (autenticado pela assinatura).
  app.use("/api", paymentsWebhookRouter);

  // Verifica o JWT (header Authorization ou cookie) e anexa o estado de auth à requisição.
  app.use(
    clerkMiddleware({
      authorizedParties: [env.WEB_ORIGIN],
    }),
  );

  app.use("/api", usersRouter);
  app.use("/api/profile", profileRouter);
  app.use("/api/jobs", jobsRouter);
  app.use("/api", resumesRouter);
  app.use("/api", creditsRouter);
  app.use("/api", paymentsRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
