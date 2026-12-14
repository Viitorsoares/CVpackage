import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError } from "../../lib/app-error.js";

/** Situação do pagamento já traduzida do provedor. */
export type ProviderStatus = "pending" | "approved" | "cancelled" | "rejected" | "refunded";

export type ProviderPayment = {
  providerPaymentId: string;
  status: ProviderStatus;
  amountCents: number;
  externalReference: string | null;
};

export type CreatedPix = ProviderPayment & {
  pixCode: string;
  pixQrBase64: string;
  expiresAt: Date;
};

export type CreatePixInput = {
  /** Nosso id do pagamento: vai como external_reference e chave de idempotência. */
  paymentId: string;
  amountCents: number;
  description: string;
  payerEmail: string;
  expiresAt: Date;
};

/** Contrato com o provedor de Pix (o Mercado Pago em produção; um falso nos testes). */
export interface PixProvider {
  createPix(input: CreatePixInput): Promise<CreatedPix>;
  getPayment(providerPaymentId: string): Promise<ProviderPayment>;
}

// ---------------- Mercado Pago (API REST /v1/payments) ----------------

const MP_API = "https://api.mercadopago.com";
const TIMEOUT_MS = 15_000;

const mpPaymentSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  status: z.string(),
  transaction_amount: z.number(),
  external_reference: z.string().nullish(),
  date_of_expiration: z.string().nullish(),
  point_of_interaction: z
    .object({
      transaction_data: z
        .object({ qr_code: z.string().nullish(), qr_code_base64: z.string().nullish() })
        .nullish(),
    })
    .nullish(),
});

/** Traduz os status do Mercado Pago para os nossos. */
export function mapMercadoPagoStatus(status: string): ProviderStatus {
  switch (status) {
    case "approved":
      return "approved";
    case "cancelled":
      return "cancelled";
    case "rejected":
      return "rejected";
    case "refunded":
    case "charged_back":
      return "refunded";
    default: // pending, in_process, authorized, in_mediation
      return "pending";
  }
}

const toCents = (amount: number) => Math.round(amount * 100);

function toProviderPayment(data: z.infer<typeof mpPaymentSchema>): ProviderPayment {
  return {
    providerPaymentId: data.id,
    status: mapMercadoPagoStatus(data.status),
    amountCents: toCents(data.transaction_amount),
    externalReference: data.external_reference ?? null,
  };
}

/** Resume o erro do Mercado Pago: `message` + descrições de `cause` (sem dados sensíveis). */
export function providerErrorText(body: unknown): string {
  if (typeof body !== "object" || body === null) return "sem corpo de resposta";
  const data = body as { message?: unknown; error?: unknown; cause?: unknown };
  const causes = Array.isArray(data.cause)
    ? data.cause
        .map((item: { code?: unknown; description?: unknown }) =>
          [item?.code, item?.description].filter((part) => part !== undefined && part !== "").join(" "),
        )
        .filter(Boolean)
    : [];
  const parts = [data.message, data.error, ...causes].filter(
    (part): part is string | number => typeof part === "string" || typeof part === "number",
  );
  return parts.length > 0 ? [...new Set(parts.map(String))].join(" | ").slice(0, 300) : "erro sem descrição";
}

/** Dica para cada recusa de credencial do Mercado Pago (vistas na prática). */
export function unauthorizedHint(errorText: string): string {
  if (/live credentials/i.test(errorText)) {
    return 'MP_ACCESS_TOKEN é de PRODUÇÃO e a aplicação ainda não pode usá-lo: ative as credenciais de produção no painel ou use as credenciais de teste';
  }
  if (/authorization value not present|must provide/i.test(errorText)) {
    return 'MP_ACCESS_TOKEN não é um Access Token: confira se não colou a "Public Key" ou o texto de exemplo';
  }
  if (/invalid access token/i.test(errorText)) {
    return "MP_ACCESS_TOKEN inválido ou revogado: copie de novo o Access Token no painel";
  }
  return "confira MP_ACCESS_TOKEN no apps/api/.env";
}

/** Em testes com credenciais de teste, o pagador precisa ser o "comprador de teste". Nunca em produção. */
function payerEmailFor(userEmail: string) {
  return env.NODE_ENV !== "production" && env.MP_TEST_PAYER_EMAIL ? env.MP_TEST_PAYER_EMAIL : userEmail;
}

/** Data no formato aceito pelo Mercado Pago (com fuso explícito). */
const mpDate = (date: Date) => date.toISOString().replace("Z", "+00:00");

async function mpFetch(path: string, init: RequestInit & { idempotencyKey?: string } = {}) {
  if (!env.MP_ACCESS_TOKEN) {
    throw new AppError(503, "PAYMENTS_UNAVAILABLE", "Pagamentos indisponíveis no momento.");
  }
  const response = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const errorText = providerErrorText(body);
    let detail = `HTTP ${response.status}: ${errorText}`;
    if (response.status === 401) detail += ` (${unauthorizedHint(errorText)})`;
    if (/without key enabled for QR|13253/i.test(errorText)) {
      detail += " (a conta do Mercado Pago que RECEBE não tem chave Pix cadastrada: cadastre uma no app do Mercado Pago)";
    }
    console.error(`Mercado Pago respondeu ${detail} em ${path}. Corpo:`, JSON.stringify(body)?.slice(0, 800));
    // Em produção não expõe detalhes do provedor ao usuário; em desenvolvimento, mostra para diagnóstico.
    const hint = env.NODE_ENV === "production" ? "" : ` [Mercado Pago, ${detail}]`;
    throw new AppError(
      502,
      "PAYMENT_PROVIDER_ERROR",
      `Não foi possível falar com o Mercado Pago. Tente novamente.${hint}`,
    );
  }
  return mpPaymentSchema.parse(body);
}

export const mercadoPagoProvider: PixProvider = {
  async createPix(input) {
    const data = await mpFetch("/v1/payments", {
      method: "POST",
      idempotencyKey: input.paymentId,
      body: JSON.stringify({
        transaction_amount: input.amountCents / 100,
        description: input.description,
        payment_method_id: "pix",
        external_reference: input.paymentId,
        date_of_expiration: mpDate(input.expiresAt),
        payer: { email: payerEmailFor(input.payerEmail) },
        // Só com endereço público: o Mercado Pago não alcança localhost.
        ...(env.PUBLIC_API_URL
          ? { notification_url: `${env.PUBLIC_API_URL.replace(/\/$/, "")}/api/webhooks/mercadopago` }
          : {}),
      }),
    });

    const transaction = data.point_of_interaction?.transaction_data;
    if (!transaction?.qr_code || !transaction.qr_code_base64) {
      console.error("Mercado Pago não devolveu o QR Code do Pix para o pagamento", data.id);
      throw new AppError(502, "PAYMENT_PROVIDER_ERROR", "O Mercado Pago não gerou o Pix. Tente novamente.");
    }

    return {
      ...toProviderPayment(data),
      pixCode: transaction.qr_code,
      pixQrBase64: transaction.qr_code_base64,
      expiresAt: data.date_of_expiration ? new Date(data.date_of_expiration) : input.expiresAt,
    };
  },

  async getPayment(providerPaymentId) {
    if (!/^\d+$/.test(providerPaymentId)) {
      throw new AppError(400, "INVALID_PAYMENT_ID", "Identificador de pagamento inválido.");
    }
    return toProviderPayment(await mpFetch(`/v1/payments/${providerPaymentId}`));
  },
};

/**
 * Detecta, sem expor o valor, os enganos comuns no MP_ACCESS_TOKEN: o texto de exemplo do
 * .env.example ou a Public Key (formato de UUID), que o Mercado Pago recusa com
 * "authorization value not present".
 */
export function accessTokenProblem(token: string | undefined): string | null {
  if (!token) return null;
  if (token !== token.trim() || /^["']|["']$/.test(token)) return "tem espaços ou aspas sobrando";
  if (/x{4,}/i.test(token)) return "ainda é o texto de exemplo do .env.example";
  if (/^(TEST|APP_USR)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return 'parece ser a "Public Key"; use o "Access Token" (mesma tela de credenciais)';
  }
  return null;
}

/** Tipo da credencial pelo prefixo (o valor nunca é exibido). */
export function accessTokenKind(token: string | undefined): string {
  if (!token) return "não configurada (compra de créditos indisponível)";
  if (token.startsWith("TEST-")) return "de TESTE (prefixo TEST-)";
  if (token.startsWith("APP_USR-")) return "de PRODUÇÃO ou de usuário de teste (prefixo APP_USR-)";
  return "com prefixo desconhecido";
}

if (env.NODE_ENV !== "test") {
  console.log(`Mercado Pago: credencial ${accessTokenKind(env.MP_ACCESS_TOKEN)}.`);
  if (env.MP_TEST_PAYER_EMAIL && env.NODE_ENV !== "production") {
    console.log("Mercado Pago: usando o comprador de teste (MP_TEST_PAYER_EMAIL) como pagador.");
  }
  const tokenProblem = accessTokenProblem(env.MP_ACCESS_TOKEN);
  if (tokenProblem) console.warn(`Atenção: MP_ACCESS_TOKEN ${tokenProblem}. O pagamento via Pix vai falhar.`);
}

// O provedor ativo pode ser trocado nos testes (sem chamar o Mercado Pago de verdade).
let activeProvider: PixProvider = mercadoPagoProvider;
export const getPixProvider = () => activeProvider;
export function setPixProviderForTests(provider: PixProvider) {
  if (env.NODE_ENV !== "test") throw new Error("setPixProviderForTests só pode ser usado nos testes.");
  activeProvider = provider;
}
