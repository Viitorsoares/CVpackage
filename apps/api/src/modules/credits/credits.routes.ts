import { Router } from "express";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./credits.controller.js";

// Montado em /api. requireUser por rota, para não interceptar outras rotas de /api.
export const creditsRouter = Router();

creditsRouter.get("/credits", requireUser, controller.getWallet);
creditsRouter.post("/resumes/:id/unlock", requireUser, controller.unlockResume);
