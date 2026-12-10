import type { Request, Response } from "express";
import { getUserId } from "../../middlewares/current-user.js";
import { resumeIdParamsSchema } from "./credits.schemas.js";
import * as service from "./credits.service.js";

export async function getWallet(_req: Request, res: Response) {
  const wallet = await service.getWallet(getUserId(res));
  res.json({
    balance: wallet.balance,
    unlockCost: service.UNLOCK_COST,
    packages: wallet.packages,
    entries: wallet.entries,
  });
}

export async function unlockResume(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  const result = await service.unlockResume(getUserId(res), id);
  res.json({ unlocked: true, charged: result.charged, balance: result.balance });
}
