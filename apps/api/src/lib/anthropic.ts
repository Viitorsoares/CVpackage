import Anthropic from "@anthropic-ai/sdk";
import { env } from "../config/env.js";

/**
 * Nulo quando ANTHROPIC_API_KEY não está configurada. A chave nunca sai do servidor.
 * O timeout é folgado porque o modelo "pensa" antes de responder (pode levar um minuto ou mais).
 */
export const anthropic = env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 180_000, maxRetries: 1 })
  : null;

export { Anthropic };
