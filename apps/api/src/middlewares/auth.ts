import { getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/app-error.js";

/** Retorna o clerkId da sessão verificada ou lança 401. */
export function getClerkId(req: Request): string {
  const auth = getAuth(req);
  if (!auth.isAuthenticated) {
    throw new AppError(401, "UNAUTHENTICATED", "Sessão ausente ou inválida.");
  }
  return auth.userId;
}

/** Guard de rotas privadas: responde 401 em JSON (API não redireciona). */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  getClerkId(req);
  next();
}
