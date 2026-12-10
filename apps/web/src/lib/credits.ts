import { cache } from "react";
import { apiFetch, type ApiWallet } from "./api-client";
import { getAuthToken } from "./current-user";

/**
 * Carteira do usuário (saldo, extrato e pacotes). Deduplicada por renderização.
 * Só servidor (usa o token do Clerk); formatação fica em credits-format.ts.
 */
export const getWallet = cache(async (): Promise<ApiWallet | null> => {
  const token = await getAuthToken();
  if (!token) return null;
  try {
    return await apiFetch<ApiWallet>("/api/credits", token);
  } catch (error) {
    console.error("Falha ao carregar /api/credits:", error);
    return null;
  }
});
