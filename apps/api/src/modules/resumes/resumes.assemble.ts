import { canonicalName, normalizeKey } from "../../lib/tech-aliases.js";
import { toMonth } from "../../lib/month.js";
import type { getFullProfile } from "../profile/profile.service.js";
import { termCoversRequirement } from "./resumes.compat.js";
import { MAX_RESUME_ACHIEVEMENTS, type AiResume, type Requirement, type ResumeContent } from "./resumes.schemas.js";

export type ProfileData = Awaited<ReturnType<typeof getFullProfile>>;

type Contact = ResumeContent["contact"];

const clean = (value: string, max: number) => value.trim().replace(/\s+/g, " ").slice(0, max);

/**
 * CONFERÊNCIA DE FIDELIDADE. A IA só ESCOLHE e REESCREVE; o que é fato verificável
 * (cargo, empresa, datas, formação) vem sempre do perfil, e qualquer referência
 * a item inexistente é descartada. Tecnologias e competências também precisam
 * existir no perfil.
 */
export function assembleResume(ai: AiResume, profile: ProfileData, contact: Contact) {
  // Vocabulário permitido: tecnologias das experiências + competências do perfil.
  const allowed = new Map<string, string>();
  for (const skill of profile.skills) allowed.set(normalizeKey(canonicalName(skill.name)), skill.name);
  for (const experience of profile.experiences) {
    for (const tech of experience.technologies) {
      const key = normalizeKey(canonicalName(tech));
      if (!allowed.has(key)) allowed.set(key, tech);
    }
  }
  const onlyAllowed = (names: string[]) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const name of names) {
      const key = normalizeKey(canonicalName(name));
      const original = allowed.get(key);
      if (original && !seen.has(key)) {
        seen.add(key);
        result.push(original);
      }
    }
    return result;
  };

  // Experiências: ordem e reescrita vêm da IA; fatos vêm do perfil.
  const byId = new Map(profile.experiences.map((item) => [item.id, item]));
  const used = new Set<string>();
  const experiences: ResumeContent["experiences"] = [];
  for (const item of ai.experiences) {
    const base = byId.get(item.id);
    if (!base || used.has(base.id)) continue;
    used.add(base.id);
    const bullets = item.bullets.map((b) => clean(b, 500)).filter(Boolean).slice(0, 8);
    const technologies = onlyAllowed(item.technologies);
    experiences.push({
      company: base.company,
      role: base.role,
      location: base.location,
      startDate: toMonth(base.startDate),
      endDate: toMonth(base.endDate),
      bullets: bullets.length > 0 ? bullets : base.highlights.slice(0, 8),
      technologies: technologies.length > 0 ? technologies : base.technologies.slice(0, 30),
    });
  }
  // Se a IA não referenciou nenhuma experiência válida, usa as do perfil como estão.
  if (experiences.length === 0) {
    for (const base of profile.experiences) {
      experiences.push({
        company: base.company,
        role: base.role,
        location: base.location,
        startDate: toMonth(base.startDate),
        endDate: toMonth(base.endDate),
        bullets: base.highlights.slice(0, 8),
        technologies: base.technologies.slice(0, 30),
      });
    }
  }

  // Formação: só ids existentes; se nenhum for válido, inclui todas.
  const educationById = new Map(profile.educations.map((item) => [item.id, item]));
  const chosenEducations = [...new Set(ai.educationIds)]
    .map((id) => educationById.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const educations = (chosenEducations.length > 0 ? chosenEducations : profile.educations).map((item) => ({
    institution: item.institution,
    degree: item.degree,
    fieldOfStudy: item.fieldOfStudy,
    startDate: toMonth(item.startDate),
    endDate: toMonth(item.endDate),
  }));

  // Requisitos da vaga, com nomes padronizados e sem repetição.
  const seenRequirements = new Set<string>();
  const requirements: Requirement[] = [];
  for (const item of ai.requirements) {
    const name = canonicalName(clean(item.name, 80));
    const key = normalizeKey(name);
    if (!key || seenRequirements.has(key)) continue;
    seenRequirements.add(key);

    // Alternativas equivalentes ("ou"): sem repetição e sem repetir o próprio nome.
    const seenAlternatives = new Set<string>([key]);
    const alternatives: string[] = [];
    for (const raw of item.alternatives) {
      const alternative = canonicalName(clean(raw, 80));
      const alternativeKey = normalizeKey(alternative);
      if (!alternativeKey || seenAlternatives.has(alternativeKey)) continue;
      seenAlternatives.add(alternativeKey);
      alternatives.push(alternative);
      if (alternatives.length >= 12) break;
    }

    requirements.push({ name, category: item.category, importance: item.importance, alternatives });
    if (requirements.length >= 40) break;
  }

  // Competências: só as que existem no perfil (ou nas tecnologias das experiências).
  const skills = onlyAllowed(ai.skills);
  // Rede de segurança: competência do perfil que a vaga pede entra sempre, mesmo que a IA a tenha omitido.
  for (const skill of profile.skills) {
    const key = normalizeKey(canonicalName(skill.name));
    const already = skills.some((name) => normalizeKey(canonicalName(name)) === key);
    if (!already && requirements.some((requirement) => termCoversRequirement(skill.name, requirement))) {
      skills.push(skill.name);
    }
  }

  // Cursos e certificados: TODOS os do perfil entram, com o texto EXATO cadastrado.
  // Primeiro os que a IA marcou como relacionados à vaga (na ordem dela; ids inválidos são
  // descartados), depois os demais na ordem do perfil.
  const achievementById = new Map(profile.achievements.map((item) => [item.id, item]));
  const relevant = [...new Set(ai.achievementIds)]
    .map((id) => achievementById.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const relevantIds = new Set(relevant.map((item) => item.id));
  const achievements = [...relevant, ...profile.achievements.filter((item) => !relevantIds.has(item.id))]
    .slice(0, MAX_RESUME_ACHIEVEMENTS)
    .map((item) => ({ type: item.type, title: item.title, description: item.description }));

  const content: ResumeContent = {
    contact,
    headline: clean(ai.headline, 120) || profile.profile?.headline || null,
    summary: clean(ai.summary, 1500) || profile.profile?.summary || null,
    experiences,
    educations,
    skills: skills.slice(0, 60),
    // Idiomas e níveis vêm do perfil, exatamente como o usuário cadastrou.
    languages: profile.languages.slice(0, 10).map((item) => ({ name: item.name, level: item.level })),
    achievements,
  };

  return { content, requirements, language: ai.language };
}
