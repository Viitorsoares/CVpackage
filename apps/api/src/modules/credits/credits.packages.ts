/**
 * Pacotes de créditos à venda. O preço vale SEMPRE daqui (servidor), nunca do cliente.
 * 1 crédito libera o download de 1 currículo. Pagamento somente via Pix.
 */
export const CREDIT_PACKAGES = [
  { id: "pack-100", credits: 100, priceCents: 1490 },
  { id: "pack-400", credits: 400, priceCents: 3990 },
] as const;

export type CreditPackage = (typeof CREDIT_PACKAGES)[number];

export function findPackage(id: string): CreditPackage | undefined {
  return CREDIT_PACKAGES.find((pack) => pack.id === id);
}
