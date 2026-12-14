"use server";

import { auth } from "@clerk/nextjs/server";
import { runApi } from "@/lib/action-helpers";
import { apiRequest, apiUpload, ApiError, type ImportDraft, type ImportResult } from "@/lib/api-client";
import type { FormState } from "@/lib/form-state";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type ReadResumeState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; draft: ImportDraft };

/** Envia o arquivo à API, que devolve um rascunho para revisão. Nada é salvo aqui. */
export async function readResumeFileAction(_prev: ReadResumeState, data: FormData): Promise<ReadResumeState> {
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Escolha um arquivo PDF ou DOCX." };
  }
  // Conferência rápida para dar uma mensagem clara; a API valida o conteúdo de verdade.
  if (file.size > MAX_FILE_BYTES) {
    return { status: "error", message: "O arquivo passa de 5 MB. Envie uma versão menor." };
  }
  if (!/\.(pdf|docx)$/i.test(file.name)) {
    return { status: "error", message: "Envie o currículo em PDF ou DOCX." };
  }

  const { getToken } = await auth();
  const token = await getToken();
  if (!token) return { status: "error", message: "Sua sessão expirou. Entre novamente." };

  try {
    const { draft } = await apiUpload<{ draft: ImportDraft }>("/api/profile/import", token, file);
    return { status: "success", draft };
  } catch (error) {
    if (error instanceof ApiError) return { status: "error", message: error.message };
    console.error("Falha ao importar currículo:", error);
    return { status: "error", message: "Não foi possível ler o currículo. Tente novamente." };
  }
}

/** Corpo já no formato da API (montado pela tela de revisão). */
export type ImportConfirmBody = {
  profile: ImportDraft["profile"];
  experiences: {
    company: string;
    role: string;
    location: string;
    startDate: string;
    endDate: string;
    highlights: string[];
    technologies: string[];
  }[];
  educations: { institution: string; degree: string; fieldOfStudy: string; startDate: string; endDate: string }[];
  skills: { name: string }[];
  languages: { name: string; level: string }[];
  achievements: ImportDraft["achievements"];
};

export async function confirmImportAction(body: ImportConfirmBody): Promise<FormState & { result?: ImportResult }> {
  let result: ImportResult | undefined;
  const state = await runApi(
    async (token) => {
      result = await apiRequest<ImportResult>("/api/profile/import/confirm", token, { method: "POST", body });
    },
    { revalidate: "/profile" },
  );
  return { ...state, result };
}
