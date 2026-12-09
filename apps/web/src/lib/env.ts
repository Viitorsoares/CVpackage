import { z } from "zod";

const serverEnvSchema = z.object({
  API_URL: z.url(),
});

/** Variáveis usadas apenas no servidor do Next.js. Falha cedo se estiverem ausentes. */
export const serverEnv = serverEnvSchema.parse({ API_URL: process.env.API_URL });
