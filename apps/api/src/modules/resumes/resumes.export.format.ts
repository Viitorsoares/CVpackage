import { LEVEL_LABELS } from "../../lib/language-levels.js";
import type { ResumeContent } from "./resumes.schemas.js";

/**
 * Textos e formatação comuns ao PDF e ao DOCX. Espelham a prévia da web
 * (apps/web/.../resume-preview.tsx): mudou lá, mude aqui.
 */
export const EXPORT_LABELS = {
  pt: {
    summary: "Resumo",
    experience: "Experiência profissional",
    education: "Formação acadêmica",
    skills: "Competências",
    languages: "Idiomas",
    technologies: "Tecnologias",
    achievements: "Cursos e certificações",
    course: "Curso",
    certificate: "Certificado",
    present: "atual",
    locale: "pt-BR",
    filePrefix: "Curriculo",
  },
  en: {
    summary: "Summary",
    experience: "Professional experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    technologies: "Technologies",
    achievements: "Courses and certifications",
    course: "Course",
    certificate: "Certificate",
    present: "Present",
    locale: "en-US",
    filePrefix: "Resume",
  },
} as const;

export type ExportLabels = (typeof EXPORT_LABELS)[keyof typeof EXPORT_LABELS];

export const labelsFor = (language: string): ExportLabels =>
  language === "en" ? EXPORT_LABELS.en : EXPORT_LABELS.pt;

function month(value: string, locale: string) {
  if (!/^\d{4}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}-01T00:00:00.000Z`),
  );
}

export function periodText(start: string, end: string | null, t: ExportLabels) {
  return `${month(start, t.locale)} – ${end ? month(end, t.locale) : t.present}`;
}

const bareUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function contactLine(contact: ResumeContent["contact"]) {
  return [
    contact.email,
    contact.phone,
    contact.location,
    contact.linkedinUrl && bareUrl(contact.linkedinUrl),
    contact.githubUrl && bareUrl(contact.githubUrl),
    contact.websiteUrl && bareUrl(contact.websiteUrl),
  ]
    .filter(Boolean)
    .join(" · ");
}

export function languagesText(languages: ResumeContent["languages"], language: string) {
  const key = language === "en" ? "en" : "pt";
  return languages.map((item) => `${item.name} (${LEVEL_LABELS[item.level][key]})`).join(", ");
}

/** Nome no topo do currículo (sem nome cadastrado, usa o e-mail, como na prévia). */
export const displayName = (contact: ResumeContent["contact"]) => contact.name || contact.email;

/** "Curriculo - Maria Silva - Desenvolvedora Front-end": só ASCII, seguro em qualquer sistema. */
export function exportFileName(name: string, jobTitle: string, language: string, extension: "pdf" | "docx") {
  const clean = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9 .\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60)
      .trim();

  const parts = [labelsFor(language).filePrefix, clean(name), clean(jobTitle)].filter(Boolean);
  return `${parts.join(" - ")}.${extension}`;
}

/** "AWS Certified Cloud Practitioner · Certificado" */
export function achievementTitle(item: ResumeContent["achievements"][number], t: ExportLabels) {
  return `${item.title} · ${item.type === "CERTIFICATE" ? t.certificate : t.course}`;
}
