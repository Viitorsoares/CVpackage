import { notFound, redirect } from "next/navigation";
import { ApiError, apiFetch, type ApiJob } from "./api-client";
import { getAuthToken } from "./current-user";

/** Carrega uma vaga do usuário; 400/404 da API viram a página "não encontrado". */
export async function loadJob(id: string): Promise<ApiJob> {
  const token = await getAuthToken();
  if (!token) redirect("/sign-in");

  try {
    return (await apiFetch<{ job: ApiJob }>(`/api/jobs/${encodeURIComponent(id)}`, token)).job;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
