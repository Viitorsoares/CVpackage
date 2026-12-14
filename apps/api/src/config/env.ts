import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_ORIGIN: z.url(),
  DATABASE_URL: z.string().startsWith("postgres"),
  CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  CLERK_SECRET_KEY: z.string().startsWith("sk_"),
  // Opcional: sem a chave, só a geração de currículo fica indisponível (503).
  ANTHROPIC_API_KEY: z.string().min(10).optional(),
  RESUME_MODEL: z.string().min(1).default("claude-haiku-5-5"),
  // Pix (Mercado Pago). Opcionais: sem o token, só a compra de créditos fica indisponível (503).
  MP_ACCESS_TOKEN: z.string().min(10).optional(),
  MP_WEBHOOK_SECRET: z.string().min(10).optional(),
  // Endereço público da API (https) para o Mercado Pago avisar pagamentos. Sem ele, a
  // confirmação acontece pela consulta da página de pagamento (útil em localhost).
  PUBLIC_API_URL: z.url().optional(),
  // Só para testes no Mercado Pago (ignorado em produção): e-mail do "comprador de teste",
  // usado como pagador no lugar do e-mail do usuário logado.
  MP_TEST_PAYER_EMAIL: z.email().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
