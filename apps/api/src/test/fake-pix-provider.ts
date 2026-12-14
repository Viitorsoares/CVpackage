import type { CreatePixInput, PixProvider, ProviderPayment, ProviderStatus } from "../modules/payments/payments.provider.js";

/** Mercado Pago de mentira: guarda as cobranças em memória e deixa o teste mudar a situação. */
export function createFakePixProvider() {
  const payments = new Map<string, ProviderPayment>();
  const created: CreatePixInput[] = [];
  let nextId = 1_000_000 + Math.floor(Math.random() * 1_000_000);
  let failGet = false;

  const provider: PixProvider = {
    async createPix(input) {
      created.push(input);
      const providerPaymentId = String(nextId++);
      const payment: ProviderPayment = {
        providerPaymentId,
        status: "pending",
        amountCents: input.amountCents,
        externalReference: input.paymentId,
      };
      payments.set(providerPaymentId, payment);
      return { ...payment, pixCode: `00020126-pix-${providerPaymentId}`, pixQrBase64: "iVBORw0KGgo=", expiresAt: input.expiresAt };
    },
    async getPayment(providerPaymentId) {
      if (failGet) throw new Error("provedor fora do ar");
      const payment = payments.get(providerPaymentId);
      if (!payment) throw new Error(`pagamento ${providerPaymentId} não existe no provedor falso`);
      return { ...payment };
    },
  };

  return {
    provider,
    created,
    setStatus(providerPaymentId: string, status: ProviderStatus, patch: Partial<ProviderPayment> = {}) {
      const payment = payments.get(providerPaymentId);
      if (!payment) throw new Error("pagamento inexistente");
      payments.set(providerPaymentId, { ...payment, ...patch, status });
    },
    setFailGet(value: boolean) {
      failGet = value;
    },
  };
}
