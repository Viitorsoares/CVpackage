"use server";

import { redirect } from "next/navigation";
import { runApi, text, UUID } from "@/lib/action-helpers";
import { apiFetch, apiRequest, type ApiPayment } from "@/lib/api-client";
import { getAuthToken } from "@/lib/current-user";
import type { FormState } from "@/lib/form-state";

/** Cria (ou reaproveita) o Pix do pacote e abre a página de pagamento. Preço: só na API. */
export async function createPixAction(_prev: FormState, data: FormData): Promise<FormState> {
  const packageId = text(data, "packageId");

  let paymentId = "";
  const result = await runApi(
    async (token) => {
      const created = await apiRequest<{ payment: { id: string } }>("/api/payments", token, {
        method: "POST",
        body: { packageId },
      });
      paymentId = created.payment.id;
    },
    { revalidate: "/credits" },
  );

  if (result.status === "success") redirect(`/credits/pix/${paymentId}`);
  return result;
}

/** Consulta a situação do pagamento (a API confere no Mercado Pago enquanto pendente). */
export async function getPaymentAction(id: string): Promise<ApiPayment | null> {
  if (!UUID.test(id)) return null;
  const token = await getAuthToken();
  if (!token) return null;
  try {
    return (await apiFetch<{ payment: ApiPayment }>(`/api/payments/${id}`, token)).payment;
  } catch (error) {
    console.error("Falha ao consultar pagamento:", error);
    return null;
  }
}
