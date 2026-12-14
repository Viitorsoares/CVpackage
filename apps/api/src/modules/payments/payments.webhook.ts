import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Valida a assinatura dos avisos (webhooks) do Mercado Pago.
 * Cabeçalho `x-signature: ts=<timestamp>,v1=<hmac>`; o HMAC-SHA256 (hex), com a
 * "assinatura secreta" do painel, é calculado sobre o manifesto:
 *   id:<data.id>;request-id:<x-request-id>;ts:<ts>;
 * (partes ausentes são omitidas; data.id alfanumérico vai em minúsculas).
 */
export function verifyMercadoPagoSignature(input: {
  secret: string;
  signatureHeader: string | undefined;
  requestId: string | undefined;
  dataId: string | undefined;
  /** Rejeita avisos antigos (repetição). Padrão: 15 minutos. */
  maxAgeMs?: number;
  now?: number;
}): boolean {
  const { secret, signatureHeader, requestId, dataId, maxAgeMs = 15 * 60_000, now = Date.now() } = input;
  if (!signatureHeader) return false;

  const parts = new Map(
    signatureHeader.split(",").map((part) => {
      const [key, ...rest] = part.split("=");
      return [key?.trim() ?? "", rest.join("=").trim()] as const;
    }),
  );
  const ts = parts.get("ts");
  const v1 = parts.get("v1");
  if (!ts || !v1 || !/^\d+$/.test(ts) || !/^[0-9a-f]+$/i.test(v1)) return false;

  // O Mercado Pago envia ts em milissegundos; aceita também segundos.
  const tsMs = ts.length <= 10 ? Number(ts) * 1000 : Number(ts);
  if (Math.abs(now - tsMs) > maxAgeMs) return false;

  let manifest = "";
  if (dataId) manifest += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;

  const expected = createHmac("sha256", secret).update(manifest).digest();
  const received = Buffer.from(v1, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
