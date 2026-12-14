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

export type AchievementType = "COURSE" | "CERTIFICATE";

export type ApiAchievement = { id: string; type: AchievementType; title: string; description: string | null };

export type ApiProfileData = {
  profile: ApiProfile;
  experiences: ApiExperience[];
  educations: ApiEducation[];
  skills: ApiSkill[];
  languages: ApiLanguage[];
  achievements: ApiAchievement[];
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
  /** Cursos e certificados escolhidos para a vaga (copiados do perfil). */
  achievements: { type: AchievementType; title: string; description: string | null }[];
};

export type ApiCompat = {
  total: number;
  matched: ApiRequirement[];
  missing: ApiRequirement[];
  percent: number | null;
};

export type ReviewStatus = "MET" | "PARTIAL" | "NOT_MET";

/** Última avaliação feita pela IA ("Reavaliar com IA"). Nula se nunca avaliado. */
export type ApiAiReview = {
  evaluatedAt: string;
  /** O currículo foi editado depois da avaliação. */
  stale: boolean;
  percent: number | null;
  items: (ApiRequirement & { alternatives?: string[]; status: ReviewStatus; evidence: string; reason: string })[];
};

export type ApiResume = {
  id: string;
  jobPostingId: string;
  language: string;
  model: string;
  content: ResumeContent;
  requirements: ApiRequirement[];
  compat: ApiCompat;
  aiReview: ApiAiReview | null;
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

export type PaymentStatus = "PENDING" | "APPROVED" | "EXPIRED" | "CANCELLED" | "REJECTED" | "REFUNDED";

export type ApiPayment = {
  id: string;
  status: PaymentStatus;
  packageId: string;
  credits: number;
  amountCents: number;
  /** Só enquanto PENDING. */
  pixCode: string | null;
  pixQrBase64: string | null;
  expiresAt: string;
  paidAt: string | null;
  createdAt: string;
};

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

// ---- Importação de currículo pronto ----

export type ImportDraft = {
  profile: {
    headline: string;
    summary: string;
    phone: string;
    linkedinUrl: string;
    githubUrl: string;
    websiteUrl: string;
  };
  experiences: {
    company: string;
    role: string;
    location: string;
    startDate: string;
    endDate: string;
    current: boolean;
    highlights: string[];
    technologies: string[];
  }[];
  educations: {
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    current: boolean;
  }[];
  skills: string[];
  languages: { name: string; level: ApiLanguage["level"] | "" }[];
  achievements: { type: AchievementType; title: string; description: string }[];
};

export type ImportResult = {
  added: {
    profileFields: number;
    experiences: number;
    educations: number;
    skills: number;
    languages: number;
    achievements: number;
  };
  skipped: { duplicates: number; achievementsOverLimit: number };
};

/** Envia um arquivo como bytes para a API. Somente em código de servidor. */
export async function apiUpload<T>(path: string, token: string, file: Blob): Promise<T> {
  const response = await fetch(`${serverEnv.API_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
    body: Buffer.from(await file.arrayBuffer()),
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
    } | null;
    throw new ApiError(
      response.status,
      payload?.error?.message ?? `API respondeu ${response.status} em ${path}`,
      payload?.error?.code,
    );
  }
  return (await response.json()) as T;
}
