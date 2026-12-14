import { prisma } from "../../lib/prisma.js";
import type { LanguageLevel } from "../../lib/language-levels.js";
import { requestImportAi, type AiImport } from "./profile.import.ai.js";
import { extractResumeText, separateContacts, type ImportedContact } from "./profile.import.extract.js";
import { IMPORT_LIMITS, MAX_ACHIEVEMENTS, type ImportConfirmInput } from "./profile.schemas.js";

/**
 * Importação de um currículo pronto (PDF/DOCX) para o perfil, em duas etapas:
 * 1. readResumeFile: lê o arquivo e devolve um RASCUNHO (nada é salvo; o arquivo é descartado).
 * 2. confirmImport: grava o que o usuário revisou, só ADICIONANDO ao perfil.
 */

export type ImportDraft = {
  profile: { headline: string; summary: string } & { [K in keyof ImportedContact]: string };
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
  languages: { name: string; level: LanguageLevel | "" }[];
  achievements: { type: "COURSE" | "CERTIFICATE"; title: string; description: string }[];
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const cut = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);
const month = (value: string) => (MONTH.test(value.trim()) ? value.trim() : "");

function uniqueList(items: string[], itemMax: number, listMax: number) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const item = cut(raw, itemMax);
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result.slice(0, listMax);
}

/** Ajusta a resposta da IA aos limites do perfil. O usuário ainda revisa tudo antes de salvar. */
export function normalizeDraft(ai: AiImport, contact: ImportedContact): ImportDraft {
  return {
    profile: {
      headline: cut(ai.headline, 120),
      summary: ai.summary.trim().slice(0, 2000),
      phone: contact.phone ?? "",
      linkedinUrl: contact.linkedinUrl ?? "",
      githubUrl: contact.githubUrl ?? "",
      websiteUrl: contact.websiteUrl ?? "",
    },
    experiences: ai.experiences
      .map((item) => ({
        company: cut(item.company, 120),
        role: cut(item.role, 120),
        location: cut(item.location, 120),
        startDate: month(item.startDate),
        endDate: item.current ? "" : month(item.endDate),
        current: item.current,
        highlights: uniqueList(item.highlights, 500, 15),
        technologies: uniqueList(item.technologies, 50, 30),
      }))
      .filter((item) => item.company || item.role)
      .slice(0, IMPORT_LIMITS.experiences),
    educations: ai.educations
      .map((item) => ({
        institution: cut(item.institution, 160),
        degree: cut(item.degree, 120),
        fieldOfStudy: cut(item.fieldOfStudy, 120),
        startDate: month(item.startDate),
        endDate: item.current ? "" : month(item.endDate),
        current: item.current,
      }))
      .filter((item) => item.institution || item.fieldOfStudy || item.degree)
      .slice(0, IMPORT_LIMITS.educations),
    skills: uniqueList(ai.skills, 60, IMPORT_LIMITS.skills),
    languages: uniqueList(ai.languages.map((item) => item.name), 40, IMPORT_LIMITS.languages).map((name) => ({
      name,
      level: ai.languages.find((item) => cut(item.name, 40).toLowerCase() === name.toLowerCase())?.level ?? "",
    })),
    achievements: ai.achievements
      .map((item) => ({ type: item.type, title: cut(item.title, 160), description: item.description.trim().slice(0, 1000) }))
      .filter((item) => item.title)
      .slice(0, IMPORT_LIMITS.achievements),
  };
}

export async function readResumeFile(file: Buffer): Promise<ImportDraft> {
  const text = await extractResumeText(file);
  // Telefone e links saem do texto aqui e não vão para a IA.
  const { text: redacted, contact } = separateContacts(text);
  return normalizeDraft(await requestImportAi(redacted), contact);
}

// ---- Confirmação ----

const key = (...parts: (string | Date | null)[]) =>
  parts.map((part) => (part instanceof Date ? part.toISOString() : (part ?? "").trim().toLowerCase())).join("|");

/** Mantém só os itens cuja chave ainda não existe (no perfil ou antes na própria lista). */
function onlyNew<T>(items: T[], existing: Set<string>, keyOf: (item: T) => string) {
  return items.filter((item) => {
    const itemKey = keyOf(item);
    if (existing.has(itemKey)) return false;
    existing.add(itemKey);
    return true;
  });
}

const PROFILE_FIELDS = ["headline", "summary", "phone", "linkedinUrl", "githubUrl", "websiteUrl"] as const;

export async function confirmImport(userId: string, data: ImportConfirmInput) {
  return prisma.$transaction(async (tx) => {
    // Trava o usuário: duas confirmações ao mesmo tempo não duplicam itens nem passam do limite.
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;

    const profile = await tx.profile.findUnique({ where: { userId } });
    const experiences = await tx.experience.findMany({ where: { userId } });
    const educations = await tx.education.findMany({ where: { userId } });
    const skills = await tx.skill.findMany({ where: { userId } });
    const languages = await tx.language.findMany({ where: { userId } });
    const achievements = await tx.achievement.findMany({ where: { userId } });

    // Perfil: só preenche campos que estão vazios. Nada que o usuário já escreveu é trocado.
    const profileUpdate: Partial<Record<(typeof PROFILE_FIELDS)[number], string>> = {};
    for (const field of PROFILE_FIELDS) {
      const incoming = data.profile[field];
      if (incoming && !profile?.[field]) profileUpdate[field] = incoming;
    }
    if (Object.keys(profileUpdate).length > 0) {
      await tx.profile.upsert({ where: { userId }, create: { userId, ...profileUpdate }, update: profileUpdate });
    }

    const newExperiences = onlyNew(
      data.experiences,
      new Set(experiences.map((item) => key(item.company, item.role, item.startDate))),
      (item) => key(item.company, item.role, item.startDate),
    );
    const newEducations = onlyNew(
      data.educations,
      new Set(educations.map((item) => key(item.institution, item.fieldOfStudy, item.startDate))),
      (item) => key(item.institution, item.fieldOfStudy, item.startDate),
    );
    const newSkills = onlyNew(data.skills, new Set(skills.map((item) => key(item.name))), (item) => key(item.name));
    const newLanguages = onlyNew(data.languages, new Set(languages.map((item) => key(item.name))), (item) => key(item.name));
    const uniqueAchievements = onlyNew(
      data.achievements,
      new Set(achievements.map((item) => key(item.title))),
      (item) => key(item.title),
    );
    const room = Math.max(0, MAX_ACHIEVEMENTS - achievements.length);
    const newAchievements = uniqueAchievements.slice(0, room);

    if (newExperiences.length) await tx.experience.createMany({ data: newExperiences.map((item) => ({ userId, ...item })) });
    if (newEducations.length) await tx.education.createMany({ data: newEducations.map((item) => ({ userId, ...item })) });
    if (newSkills.length) await tx.skill.createMany({ data: newSkills.map((item) => ({ userId, ...item })) });
    if (newLanguages.length) await tx.language.createMany({ data: newLanguages.map((item) => ({ userId, ...item })) });
    if (newAchievements.length) await tx.achievement.createMany({ data: newAchievements.map((item) => ({ userId, ...item })) });

    const added = {
      profileFields: Object.keys(profileUpdate).length,
      experiences: newExperiences.length,
      educations: newEducations.length,
      skills: newSkills.length,
      languages: newLanguages.length,
      achievements: newAchievements.length,
    };
    const duplicates =
      data.experiences.length - newExperiences.length +
      (data.educations.length - newEducations.length) +
      (data.skills.length - newSkills.length) +
      (data.languages.length - newLanguages.length) +
      (data.achievements.length - uniqueAchievements.length);

    return { added, skipped: { duplicates, achievementsOverLimit: uniqueAchievements.length - newAchievements.length } };
  });
}
