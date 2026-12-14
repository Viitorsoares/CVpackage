import { Router } from "express";
import { burstLimit } from "../../middlewares/burst-limit.js";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./resumes.controller.js";

// Montado em /api. requireUser é aplicado por rota (e não no router inteiro)
// para não interceptar outras rotas de /api.
export const resumesRouter = Router();

resumesRouter.get("/jobs/:jobId/resumes", requireUser, controller.list);
resumesRouter.post(
  "/jobs/:jobId/resumes",
  requireUser,
  burstLimit({ max: 5, windowMs: 60_000 }),
  controller.generate,
);

resumesRouter.get("/resumes/:id", requireUser, controller.get);
resumesRouter.post(
  "/resumes/:id/review",
  requireUser,
  burstLimit({
    max: 3,
    windowMs: 5 * 60_000,
    message: "Você pode reavaliar com IA até 3 vezes a cada 5 minutos. Aguarde um pouco e tente de novo.",
  }),
  controller.review,
);
resumesRouter.get("/resumes/:id/export", requireUser, controller.exportFile);
resumesRouter.put("/resumes/:id", requireUser, controller.save);
resumesRouter.delete("/resumes/:id", requireUser, controller.remove);
