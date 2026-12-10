import { serverEnv } from "./env";

export type ApiUser = {
  id: string;
  email: string;
  name: string | null;
  imageUrl: string | null;
  createdAt: string;
};

export type ApiProfile = {
  headline: string | null;
  summary: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  websiteUrl: string | null;
};

export type ApiExperience = {
  id: string;
  company: string;
  role: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  highlights: string[];
  technologies: string[];
};

export type ApiEducation = {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string | null;
};

export type ApiSkill = { id: string; name: string; category: string | null };

export type ApiLanguage = { id: string; name: string; level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | "NATIVE" };

export type ApiProfileData = {
  profile: ApiProfile;
  experiences: ApiExperience[];
  educations: ApiEducation[];
  skills: ApiSkill[];
  languages: ApiLanguage[];
};

export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE";

export type ApiJobSummary = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  workMode: WorkMode | null;
  createdAt: string;
  preview: string;
};

export type ApiJob = Omit<ApiJobSummary, "preview"> & {
  sourceUrl: string | null;
  description: string;
  updatedAt: string;
};

export type RequirementCategory =
  | "TECHNOLOGY"
  | "SOFT_SKILL"
  | "LANGUAGE"
  | "EXPERIENCE"
  | "EDUCATION"
  | "OTHER";
export type RequirementImportance = "REQUIRED" | "PREFERRED" | "UNKNOWN";

export type ApiRequirement = {
  name: string;
  category: RequirementCategory;
  importance: RequirementImportance;
};

export type ResumeContent = {
  contact: {
    name: string;
    email: string;
    phone: string | null;
    location: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    websiteUrl: string | null;
  };
  headline: string | null;
  summary: string | null;
  experiences: {
    company: string;
    role: string;
    location: string | null;
    startDate: string;
    endDate: string | null;
    bullets: string[];
    technologies: string[];
  }[];
  educations: {
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string | null;
  }[];
  skills: string[];
  languages: { name: string; level: ApiLanguage["level"] }[];
};

export type ApiCompat = {
  total: number;
  matched: ApiRequirement[];
  missing: ApiRequirement[];
  percent: number | null;
};

export type ApiResume = {
  id: string;
  jobPostingId: string;
  language: string;
  model: string;
  content: ResumeContent;
  requirements: ApiRequirement[];
  compat: ApiCompat;
  /** Já liberado para download (1 crédito, cobrado uma única vez). */
  unlocked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ApiResumeSummary = {
  id: string;
  language: string;
  unlocked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreditEntryType = "PURCHASE" | "USAGE" | "ADJUSTMENT" | "REFUND";

export type ApiCreditEntry = {
  id: string;
  type: CreditEntryType;
  amount: number;
  resumeId: string | null;
  note: string | null;
  createdAt: string;
};

export type ApiCreditPackage = { id: string; credits: number; priceCents: number };

export type ApiWallet = {
  balance: number;
  unlockCost: number;
  packages: ApiCreditPackage[];
  entries: ApiCreditEntry[];
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown };

/** Chama a API Express enviando o JWT do Clerk. Somente em código de servidor. */
export async function apiRequest<T>(
  path: string,
  token: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<T> {
  const response = await fetch(`${serverEnv.API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string; fieldErrors?: Record<string, string> };
    } | null;
    throw new ApiError(
      response.status,
      payload?.error?.message ?? `API respondeu ${response.status} em ${path}`,
      payload?.error?.code,
      payload?.error?.fieldErrors,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const apiFetch = <T>(path: string, token: string) => apiRequest<T>(path, token);
