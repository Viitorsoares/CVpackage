import type { CreditEntryType } from "./api-client";

/** Formatação de créditos: sem dependências de servidor (pode ir para componentes cliente). */
export const entryTypeLabels: Record<CreditEntryType, string> = {
  PURCHASE: "Compra",
  USAGE: "Uso",
  ADJUSTMENT: "Ajuste",
  REFUND: "Estorno",
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatPrice = (cents: number) => brl.format(cents / 100);

export const creditsLabel = (amount: number) => `${amount} ${Math.abs(amount) === 1 ? "crédito" : "créditos"}`;
