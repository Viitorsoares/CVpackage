"use server";

import { redirect } from "next/navigation";
import { runApi, text, UUID } from "@/lib/action-helpers";
import { apiRequest, type ResumeContent } from "@/lib/api-client";
import type { FormState } from "@/lib/form-state";

/** Gera uma NOVA versão do currículo para a vaga e abre o resultado. */
export async function generateResumeAction(_prev: FormState, data: FormData): Promise<FormState> {
  const jobId = text(data, "jobId");
  if (!UUID.test(jobId)) return { status: "error", message: "Vaga inválida." };

  let resumeId = "";
  const result = await runApi(
    async (token) => {
      const created = await apiRequest<{ resume: { id: string } }>(`/api/jobs/${jobId}/resumes`, token, {
        method: "POST",
      });
      resumeId = created.resume.id;
    },
    { revalidate: `/jobs/${jobId}` },
  );

  if (result.status === "success") redirect(`/resumes/${resumeId}`);
  return result;
}

/** Salva o texto editado. A validação é da API; aqui só repassamos. */
export async function saveResumeAction(id: string, content: ResumeContent): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Currículo inválido." };
  return runApi(
    (token) => apiRequest(`/api/resumes/${id}`, token, { method: "PUT", body: content }),
    { revalidate: `/resumes/${id}` },
  );
}

/** Avalia o currículo SALVO com IA. Não altera o conteúdo; a API limita a 3 a cada 5 minutos. */
export async function reviewResumeAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Currículo inválido." };
  return runApi((token) => apiRequest(`/api/resumes/${id}/review`, token, { method: "POST" }), {
    revalidate: `/resumes/${id}`,
  });
}

/** Libera o download do currículo (1 crédito, cobrado uma única vez pela API). */
export async function unlockResumeAction(_prev: FormState, data: FormData): Promise<FormState> {
  const id = text(data, "id");
  if (!UUID.test(id)) return { status: "error", message: "Currículo inválido." };
  return runApi((token) => apiRequest(`/api/resumes/${id}/unlock`, token, { method: "POST" }), {
    revalidate: `/resumes/${id}`,
  });
}

export async function deleteResumeAction(_prev: FormState, data: FormData): Promise<FormState> {
  const id = text(data, "id");
  const jobId = text(data, "jobId");
  if (!UUID.test(id) || !UUID.test(jobId)) return { status: "error", message: "Currículo inválido." };

  const result = await runApi((token) => apiRequest(`/api/resumes/${id}`, token, { method: "DELETE" }), {
    revalidate: `/jobs/${jobId}`,
  });

  if (result.status === "success") redirect(`/jobs/${jobId}`);
  return result;
}

