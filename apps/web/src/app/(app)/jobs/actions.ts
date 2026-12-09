"use server";

import { redirect } from "next/navigation";
import { runApi, rawValues, text, UUID } from "@/lib/action-helpers";
import { apiRequest } from "@/lib/api-client";
import type { FormState } from "@/lib/form-state";

/** Cria (sem id) ou atualiza (com id) a vaga e, se tudo der certo, abre o detalhe. */
export async function saveJobAction(_prev: FormState, data: FormData): Promise<FormState> {
  const id = text(data, "id");
  if (id && !UUID.test(id)) return { status: "error", message: "Vaga inválida." };

  const body = {
    title: text(data, "title"),
    company: text(data, "company"),
    location: text(data, "location"),
    workMode: text(data, "workMode"),
    sourceUrl: text(data, "sourceUrl"),
    description: text(data, "description"),
  };

  let savedId = id;
  const result = await runApi(
    async (token) => {
      if (id) {
        await apiRequest(`/api/jobs/${id}`, token, { method: "PUT", body });
      } else {
        const created = await apiRequest<{ job: { id: string } }>("/api/jobs", token, {
          method: "POST",
          body,
        });
        savedId = created.job.id;
      }
    },
    { values: rawValues(data), revalidate: "/jobs" },
  );

  if (result.status === "success") redirect(`/jobs/${savedId}`);
  return result;
}

export async function deleteJobAction(_prev: FormState, data: FormData): Promise<FormState> {
  const id = text(data, "id");
  if (!UUID.test(id)) return { status: "error", message: "Vaga inválida." };

  const result = await runApi((token) => apiRequest(`/api/jobs/${id}`, token, { method: "DELETE" }), {
    revalidate: "/jobs",
  });

  if (result.status === "success") redirect("/jobs");
  return result;
}
