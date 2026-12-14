import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/app-error.js";
import { getUserId } from "./current-user.js";

/**
 * Freio contra rajadas (NÃO é cota de uso): impede que um script drene a conta da IA.
 * Em memória: reinicia com o servidor e não é compartilhado entre instâncias.
 * Usar depois de requireUser.
 */
export function burstLimit({
  max,
  windowMs,
  message = "Muitas gerações seguidas. Aguarde um instante e tente de novo.",
}: {
  max: number;
  windowMs: number;
  message?: string;
}) {
  const hits = new Map<string, number[]>();

  return (_req: Request, res: Response, next: NextFunction) => {
    const userId = getUserId(res);
    const now = Date.now();
    const recent = (hits.get(userId) ?? []).filter((time) => now - time < windowMs);

    if (recent.length >= max) {
      hits.set(userId, recent);
      throw new AppError(429, "TOO_MANY_REQUESTS", message);
    }

    recent.push(now);
    hits.set(userId, recent);
    next();
  };
}
