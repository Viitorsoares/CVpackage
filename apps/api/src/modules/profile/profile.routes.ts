import express, { Router } from "express";
import { burstLimit } from "../../middlewares/burst-limit.js";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./profile.controller.js";
import { MAX_RESUME_FILE_BYTES } from "./profile.import.extract.js";

export const profileRouter = Router();

profileRouter.use(requireUser);

profileRouter.get("/", controller.getProfile);
profileRouter.put("/", controller.putProfile);

profileRouter.post("/experiences", controller.postExperience);
profileRouter.put("/experiences/:id", controller.putExperience);
profileRouter.delete("/experiences/:id", controller.removeExperience);

profileRouter.post("/educations", controller.postEducation);
profileRouter.put("/educations/:id", controller.putEducation);
profileRouter.delete("/educations/:id", controller.removeEducation);

profileRouter.post("/skills", controller.postSkill);
profileRouter.delete("/skills/:id", controller.removeSkill);

profileRouter.post("/languages", controller.postLanguage);
profileRouter.put("/languages/:id", controller.putLanguage);
profileRouter.delete("/languages/:id", controller.removeLanguage);

profileRouter.post("/achievements", controller.postAchievement);
profileRouter.put("/achievements/:id", controller.putAchievement);
profileRouter.delete("/achievements/:id", controller.removeAchievement);

// Importação de currículo pronto: lê o arquivo (usa IA, por isso o freio) e depois confirma.
profileRouter.post(
  "/import",
  burstLimit({ max: 3, windowMs: 60_000, message: "Muitas importações seguidas. Aguarde um instante e tente de novo." }),
  express.raw({ type: "application/octet-stream", limit: MAX_RESUME_FILE_BYTES }),
  controller.importResume,
);
profileRouter.post("/import/confirm", controller.postImportConfirm);
