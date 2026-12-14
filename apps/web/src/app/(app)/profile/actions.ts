"use server";

import { runApi, rawValues, text, UUID } from "@/lib/action-helpers";
import { apiRequest } from "@/lib/api-client";
import type { FormState } from "@/lib/form-state";

/**
 * Server Actions são apenas a ponte entre o formulário e a API Express: montam o
 * JSON e repassam o token do Clerk. Regras e validação ficam na API.
 */

const COLLECTIONS = ["experiences", "educations", "skills", "languages", "achievements"] as const;
const REVALIDATE = "/profile";

const lines = (value: string) => value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const csv = (value: string) => value.split(",").map((s) => s.trim()).filter(Boolean);

export async function saveProfileAction(_prev: FormState, data: FormData): Promise<FormState> {
  const body = {
    headline: text(data, "headline"),
    summary: text(data, "summary"),
    phone: text(data, "phone"),
    location: text(data, "location"),
    linkedinUrl: text(data, "linkedinUrl"),
    githubUrl: text(data, "githubUrl"),
    websiteUrl: text(data, "websiteUrl"),
  };
  return runApi((token) => apiRequest("/api/profile", token, { method: "PUT", body }), {
    values: rawValues(data),
    revalidate: REVALIDATE,
  });
}

/** Cria (sem id) ou atualiza (com id) um item de uma coleção. */
async function upsert(
  collection: "experiences" | "educations" | "languages" | "achievements",
  data: FormData,
  body: unknown,
): Promise<FormState> {
  const id = text(data, "id");
  if (id && !UUID.test(id)) return { status: "error", message: "Item inválido." };

  return runApi(
    (token) =>
      id
        ? apiRequest(`/api/profile/${collection}/${id}`, token, { method: "PUT", body })
        : apiRequest(`/api/profile/${collection}`, token, { method: "POST", body }),
    { values: rawValues(data), revalidate: REVALIDATE },
  );
}

export async function saveExperienceAction(_prev: FormState, data: FormData): Promise<FormState> {
  return upsert("experiences", data, {
    company: text(data, "company"),
    role: text(data, "role"),
    location: text(data, "location"),
    startDate: text(data, "startDate"),
    endDate: data.get("current") === "on" ? "" : text(data, "endDate"),
    highlights: lines(text(data, "highlights")),
    technologies: csv(text(data, "technologies")),
  });
}

export async function saveEducationAction(_prev: FormState, data: FormData): Promise<FormState> {
  return upsert("educations", data, {
    institution: text(data, "institution"),
    degree: text(data, "degree"),
    fieldOfStudy: text(data, "fieldOfStudy"),
    startDate: text(data, "startDate"),
    endDate: data.get("current") === "on" ? "" : text(data, "endDate"),
  });
}

export async function saveLanguageAction(_prev: FormState, data: FormData): Promise<FormState> {
  return upsert("languages", data, { name: text(data, "name"), level: text(data, "level") });
}

export async function saveAchievementAction(_prev: FormState, data: FormData): Promise<FormState> {
  return upsert("achievements", data, {
    type: text(data, "type"),
    title: text(data, "title"),
    description: text(data, "description"),
  });
}

export async function addSkillAction(_prev: FormState, data: FormData): Promise<FormState> {
  const body = { name: text(data, "name"), category: text(data, "category") };
  return runApi((token) => apiRequest("/api/profile/skills", token, { method: "POST", body }), {
    values: rawValues(data),
    revalidate: REVALIDATE,
  });
}

export async function deleteItemAction(_prev: FormState, data: FormData): Promise<FormState> {
  const kind = text(data, "kind");
  const id = text(data, "id");
  if (!COLLECTIONS.some((item) => item === kind) || !UUID.test(id)) {
    return { status: "error", message: "Item inválido." };
  }
  return runApi((token) => apiRequest(`/api/profile/${kind}/${id}`, token, { method: "DELETE" }), {
    revalidate: REVALIDATE,
  });
}
