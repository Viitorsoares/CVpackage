import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import { apiFetch, type ApiUser } from "./api-client";

/** `cache` deduplica a chamada dentro de uma mesma renderização (layout + página). */
export const getAuthToken = cache(async () => {
  const { getToken } = await auth();
  return getToken();
});

export const getCurrentUser = cache(async (): Promise<ApiUser | null> => {
  const token = await getAuthToken();
  if (!token) return null;
  try {
    const data = await apiFetch<{ user: ApiUser }>("/api/me", token);
    return data.user;
  } catch (error) {
    console.error("Falha ao carregar /api/me:", error);
    return null;
  }
});
