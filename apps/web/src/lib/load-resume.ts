import { notFound, redirect } from "next/navigation";
import { ApiError, apiFetch, type ApiResume } from "./api-client";
import { getAuthToken } from "./current-user";

/** Carrega um currículo do usuário; 400/404 da API viram "não encontrado". */
export async function loadResume(id: string): Promise<ApiResume> {
  const token = await getAuthToken();
  if (!token) redirect("/sign-in");

  try {
    return (await apiFetch<{ resume: ApiResume }>(`/api/resumes/${encodeURIComponent(id)}`, token)).resume;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
