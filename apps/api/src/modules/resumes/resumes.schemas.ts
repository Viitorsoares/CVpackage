import { z } from "zod";
import { LANGUAGE_LEVELS } from "../../lib/language-levels.js";
import { emptyToNull, optionalText, optionalUrl, requiredText } from "../../lib/zod-fields.js";

export const REQUIREMENT_CATEGORIES = [
  "TECHNOLOGY",
  "SOFT_SKILL",
  "LANGUAGE",
  "EXPERIENCE",
  "EDUCATION",
  "OTHER",
] as const;
export const REQUIREMENT_IMPORTANCES = ["REQUIRED", "PREFERRED", "UNKNOWN"] as const;

/**
 * O QUE O MODELO DEVOLVE. Mantido simples (sem limites de tamanho) por causa das
 * restrições do JSON Schema da saída estruturada; tudo é saneado em resumes.assemble.ts.
 * "alternatives": quando a vaga aceita opções equivalentes ("Engenharia de Software ou ADS ou..."),
 * o requisito é UM só e basta cobrir uma das alternativas. Sem alternativas, lista vazia.
 */
export const aiResumeSchema = z.object({
  language: z.enum(["pt", "en"]),
  headline: z.string(),
  summary: z.string(),
  requirements: z.array(
    z.object({
      name: z.string(),
      category: z.enum(REQUIREMENT_CATEGORIES),
      importance: z.enum(REQUIREMENT_IMPORTANCES),
      alternatives: z.array(z.string()),
    }),
  ),
  experiences: z.array(
    z.object({ id: z.string(), bullets: z.array(z.string()), technologies: z.array(z.string()) }),
  ),
  educationIds: z.array(z.string()),
  // Cursos/certificados relacionados à vaga, do mais relevante ao menos (só ids; o texto vem do
  // perfil). Os demais entram depois automaticamente. Vazio se nenhum tiver relação.
  achievementIds: z.array(z.string()),
  skills: z.array(z.string()),
});
export type AiResume = z.infer<typeof aiResumeSchema>;

// ---- Conteúdo armazenado e editável pelo usuário ----

/** Igual ao limite do perfil (MAX_ACHIEVEMENTS): todos os cursos e certificados cabem no currículo. */
export const MAX_RESUME_ACHIEVEMENTS = 30;

const monthText = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato ano-mês (ex.: 2024-03).");
const optionalMonth = z.preprocess(
  emptyToNull,
  monthText.nullish().transform((value) => value ?? null),
);

const stringList = (itemMax: number, listMax: number) =>
  z
    .array(z.string().trim().min(1).max(itemMax, `Cada item aceita até ${itemMax} caracteres.`))
    .max(listMax, `Use no máximo ${listMax} itens.`);

type WithPeriod = { startDate: string; endDate: string | null };
const periodOrder = (item: WithPeriod, ctx: z.RefinementCtx) => {
  if (item.endDate && item.endDate < item.startDate) {
    ctx.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "O término não pode ser anterior ao início.",
    });
  }
};

export const resumeContentSchema = z.object({
  contact: z.object({
    name: z.string().trim().max(120),
    email: z.email("E-mail inválido.").max(320),
    phone: optionalText(30),
    location: optionalText(120),
    linkedinUrl: optionalUrl,
    githubUrl: optionalUrl,
    websiteUrl: optionalUrl,
  }),
  headline: optionalText(120),
  summary: optionalText(1500),
  experiences: z
    .array(
      z
        .object({
          company: requiredText(120),
          role: requiredText(120),
          location: optionalText(120),
          startDate: monthText,
          endDate: optionalMonth,
          bullets: stringList(500, 15),
          technologies: stringList(50, 30),
        })
        .superRefine(periodOrder),
    )
    .max(20),
  educations: z
    .array(
      z
        .object({
          institution: requiredText(160),
          degree: requiredText(120),
          fieldOfStudy: requiredText(120),
          startDate: monthText,
          endDate: optionalMonth,
        })
        .superRefine(periodOrder),
    )
    .max(10),
  skills: stringList(60, 60),
  // Copiados do perfil (a IA não escreve idiomas). Currículos antigos não têm o campo: lista vazia.
  languages: z
    .array(z.object({ name: requiredText(40), level: z.enum(LANGUAGE_LEVELS) }))
    .max(10)
    .default([]),
  // Cursos e certificados (todos os do perfil, relacionados à vaga primeiro). Currículos antigos
  // não têm o campo: lista vazia.
  achievements: z
    .array(
      z.object({
        type: z.enum(["COURSE", "CERTIFICATE"], { error: "Tipo inválido." }),
        title: requiredText(160),
        description: optionalText(1000),
      }),
    )
    .max(MAX_RESUME_ACHIEVEMENTS)
    .default([]),
});
export type ResumeContent = z.infer<typeof resumeContentSchema>;

// Currículos gerados antes das alternativas não têm o campo: assume lista vazia.
export const requirementsSchema = z.array(
  z.object({
    name: z.string(),
    category: z.enum(REQUIREMENT_CATEGORIES),
    importance: z.enum(REQUIREMENT_IMPORTANCES),
    alternatives: z.array(z.string()).default([]),
  }),
);
export type Requirement = z.infer<typeof requirementsSchema>[number];

export const resumeIdParamsSchema = z.object({ id: z.uuid() });
export const exportQuerySchema = z.object({
  format: z.enum(["pdf", "docx"], { error: "Formato inválido (use pdf ou docx)." }),
});
export const jobIdParamsSchema = z.object({ jobId: z.uuid() });
