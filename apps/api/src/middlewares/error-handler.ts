import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { AppError } from "../lib/app-error.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Rota não encontrada." } });
};

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
    return;
  }

  if (error instanceof ZodError) {
    // Uma mensagem por campo (a primeira), no formato que os formulários consomem.
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = issue.path.join(".") || "_";
      fieldErrors[field] ??= issue.message;
    }
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Dados inválidos.", fieldErrors },
    });
    return;
  }

  // Corpo acima do limite (express.json / express.raw).
  if (error?.type === "entity.too.large") {
    res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "O conteúdo enviado é grande demais." } });
    return;
  }

  if (isUniqueViolation(error)) {
    res.status(409).json({
      error: { code: "CONFLICT", message: "Já existe um registro com esses dados." },
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: env.NODE_ENV === "production" ? "Erro interno." : String(error?.message ?? error),
    },
  });
};
