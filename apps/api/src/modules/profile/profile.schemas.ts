import { z } from "zod";
import { LANGUAGE_LEVELS } from "../../lib/language-levels.js";
import { emptyToNull, optionalText, optionalUrl, requiredText } from "../../lib/zod-fields.js";

/** "2024-03" -> Date (dia 1, UTC). */
const monthString = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato ano-mês (ex.: 2024-03).")
  .transform((value) => new Date(`${value}-01T00:00:00.000Z`));

const optionalMonth = z.preprocess(
  emptyToNull,
  monthString.nullish().transform((value) => value ?? null),
);

const stringList = (itemMax: number, listMax: number) =>
  z
    .array(z.string().trim().min(1).max(itemMax, `Cada item aceita até ${itemMax} caracteres.`))
    .max(listMax, `Use no máximo ${listMax} itens.`)
    .default([]);

const uniqueIgnoreCase = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const endNotBeforeStart = {
  check: (data: { startDate: Date; endDate: Date | null }) =>
    !data.endDate || data.endDate >= data.startDate,
  options: { path: ["endDate"], error: "O término não pode ser anterior ao início." },
};

export const idParamsSchema = z.object({ id: z.uuid() });

export const profileSchema = z.object({
  headline: optionalText(120),
  summary: optionalText(2000),
  phone: optionalText(30),
  location: optionalText(120),
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  websiteUrl: optionalUrl,
});

export const experienceSchema = z
  .object({
    company: requiredText(120),
    role: requiredText(120),
    location: optionalText(120),
    startDate: monthString,
    endDate: optionalMonth,
    highlights: stringList(500, 15),
    technologies: stringList(50, 30).transform(uniqueIgnoreCase),
  })
  .refine(endNotBeforeStart.check, endNotBeforeStart.options);

export const educationSchema = z
  .object({
    institution: requiredText(160),
    degree: requiredText(120),
    fieldOfStudy: requiredText(120),
    startDate: monthString,
    endDate: optionalMonth,
  })
  .refine(endNotBeforeStart.check, endNotBeforeStart.options);

export const skillSchema = z.object({
  name: requiredText(60),
  category: optionalText(40),
});

export const languageSchema = z.object({
  name: requiredText(40),
  level: z.enum(LANGUAGE_LEVELS, "Escolha um nível de proficiência."),
});

export const ACHIEVEMENT_TYPES = ["COURSE", "CERTIFICATE"] as const;
/** Limite de conquistas por perfil. */
export const MAX_ACHIEVEMENTS = 30;

export const achievementSchema = z.object({
  type: z.enum(ACHIEVEMENT_TYPES, "Escolha se é um curso ou um certificado."),
  title: requiredText(160),
  description: optionalText(1000),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type EducationInput = z.infer<typeof educationSchema>;
export type SkillInput = z.infer<typeof skillSchema>;
export type LanguageInput = z.infer<typeof languageSchema>;

// ---- Importação de currículo (PDF/DOCX) ----

/** Quantos itens de cada tipo uma importação aceita. */
export const IMPORT_LIMITS = { experiences: 20, educations: 10, skills: 60, languages: 10, achievements: MAX_ACHIEVEMENTS };

const importList = <T extends z.ZodType>(item: T, max: number) =>
  z.array(item).max(max, `Use no máximo ${max} itens.`).default([]);

/** O que o usuário revisou e confirmou. Cada item passa pelas MESMAS regras do cadastro manual. */
export const importConfirmSchema = z.object({
  profile: profileSchema.pick({
    headline: true,
    summary: true,
    phone: true,
    linkedinUrl: true,
    githubUrl: true,
    websiteUrl: true,
  }),
  experiences: importList(experienceSchema, IMPORT_LIMITS.experiences),
  educations: importList(educationSchema, IMPORT_LIMITS.educations),
  skills: importList(skillSchema, IMPORT_LIMITS.skills),
  languages: importList(languageSchema, IMPORT_LIMITS.languages),
  achievements: importList(achievementSchema, IMPORT_LIMITS.achievements),
});
export type ImportConfirmInput = z.infer<typeof importConfirmSchema>;
