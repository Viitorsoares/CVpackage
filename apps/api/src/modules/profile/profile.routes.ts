import { Router } from "express";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./profile.controller.js";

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
