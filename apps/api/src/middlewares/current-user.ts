import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/app-error.js";
import { getOrCreateCurrentUser } from "../modules/users/users.service.js";
import { getClerkId } from "./auth.js";

/**
 * Para rotas que operam sobre dados do usuário: exige sessão válida e resolve o
 * usuário interno. O id vem SEMPRE do token, nunca do cliente.
 */
export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const user = await getOrCreateCurrentUser(getClerkId(req));
  res.locals.userId = user.id;
  next();
}

export function getUserId(res: Response): string {
  const userId: unknown = res.locals.userId;
  if (typeof userId !== "string") {
    throw new AppError(500, "INTERNAL_ERROR", "Usuário não resolvido na requisição.");
  }
  return userId;
}
