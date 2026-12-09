import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { ApiError } from "./api-client";
import type { FormState } from "./form-state";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const text = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
};

export function rawValues(data: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of data.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

type RunOptions = { values?: Record<string, string>; revalidate: string };

/**
 * Obtém o token do Clerk, executa a chamada à API e converte erros em FormState.
 * Não valida regras de negócio: isso é responsabilidade da API.
 * Chamadas a redirect() devem ficar FORA daqui (redirect funciona lançando exceção).
 */
export async function runApi(
  work: (token: string) => Promise<unknown>,
  { values, revalidate }: RunOptions,
): Promise<FormState> {
  const { getToken } = await auth();
  const token = await getToken();
  if (!token) return { status: "error", message: "Sua sessão expirou. Entre novamente." };

  try {
    await work(token);
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        status: "error",
        message: error.fieldErrors ? "Corrija os campos destacados." : error.message,
        code: error.code,
        fieldErrors: error.fieldErrors,
        values,
      };
    }
    console.error("Falha ao chamar a API:", error);
    return { status: "error", message: "Não foi possível salvar. Tente novamente.", values };
  }

  revalidatePath(revalidate);
  return { status: "success" };
}
