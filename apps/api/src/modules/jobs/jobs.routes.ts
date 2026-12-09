import { Router } from "express";
import { requireUser } from "../../middlewares/current-user.js";
import * as controller from "./jobs.controller.js";

export const jobsRouter = Router();

jobsRouter.use(requireUser);

jobsRouter.get("/", controller.listJobs);
jobsRouter.post("/", controller.postJob);
jobsRouter.get("/:id", controller.getJob);
jobsRouter.put("/:id", controller.putJob);
jobsRouter.delete("/:id", controller.removeJob);
