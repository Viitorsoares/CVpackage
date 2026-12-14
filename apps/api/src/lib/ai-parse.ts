import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { env } from "../config/env.js";
import { anthropic, Anthropic } from "./anthropic.js";
import { AppError } from "./app-error.js";

/**
 * O Haiku 5.5 "pensa" antes de responder (pensamento adaptativo, ligado por padrão) e esses
 * tokens de raciocínio CONTAM dentro de max_tokens. Com um limite baixo, a resposta é cortada
 * no meio do JSON. O limite alto só é cobrado pelo que for realmente usado.
 */
export const MAX_OUTPUT_TOKENS = 16_000;

type ParseOptions<S extends z.ZodType> = {
  system: string;
  content: string;
  schema: S;
  /** Mensagem para quando o modelo recusa o pedido. */
  refusalMessage: string;
};

/**
 * Chamada à IA com saída estruturada validada pelo Zod. Converte as falhas do provedor em
 * AppError com mensagens para o usuário. A saída é só dado: nunca é executada.
 */
export async function parseWithAi<S extends z.ZodType>({ system, content, schema, refusalMessage }: ParseOptions<S>) {
  if (!anthropic) {
    throw new AppError(503, "AI_NOT_CONFIGURED", "A geração por IA não está configurada no servidor.");
  }

  let response;
  try {
    response = await anthropic.messages.parse({
      model: env.RESUME_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system,
      messages: [{ role: "user", content }],
      output_config: { format: zodOutputFormat(schema) },
    });
  } catch (error) {
    // APIError: falha de rede/serviço (status HTTP). Verificado antes porque herda de AnthropicError.
    if (error instanceof Anthropic.APIError) {
      console.error("Erro da API de IA:", error.status, error.message);
      // Em produção não expõe detalhes ao usuário; em desenvolvimento, mostra para diagnóstico.
      const hint =
        env.NODE_ENV === "production" ? "" : ` [Anthropic, HTTP ${error.status ?? "?"}: ${error.message.slice(0, 300)}]`;
      throw new AppError(
        error.status === 429 ? 503 : 502,
        "AI_UNAVAILABLE",
        `O serviço de IA está indisponível no momento. Tente novamente em instantes.${hint}`,
      );
    }
    // Resposta recebida, mas que não pôde ser interpretada como JSON (ex.: cortada pelo limite).
    if (error instanceof Anthropic.AnthropicError) {
      console.error("Resposta da IA não pôde ser interpretada:", error.message);
      throw new AppError(502, "AI_BAD_RESPONSE", "A IA devolveu uma resposta incompleta. Tente novamente.");
    }
    throw error;
  }

  if (response.stop_reason === "refusal") {
    throw new AppError(422, "AI_REFUSED", refusalMessage);
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    console.error("Resposta da IA incompleta:", response.stop_reason);
    throw new AppError(502, "AI_BAD_RESPONSE", "A IA devolveu uma resposta incompleta. Tente novamente.");
  }

  return {
    output: response.parsed_output as z.infer<S>,
    model: env.RESUME_MODEL,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}
