import { AppError } from "../../lib/app-error.js";
import { getJob } from "../jobs/jobs.service.js";
import { getFullProfile } from "../profile/profile.service.js";
import { usersRepository } from "../users/users.repository.js";
import { assembleResume } from "./resumes.assemble.js";
import { requestAiResume } from "./resumes.ai.js";
import { renderResumeDocx } from "./resumes.export.docx.js";
import { displayName, exportFileName } from "./resumes.export.format.js";
import { renderResumePdf } from "./resumes.export.pdf.js";
import { resumesRepository as repo } from "./resumes.repository.js";
import { buildReviewItems, requestReviewAi, resumeTextForReview, reviewContentHash } from "./resumes.review.js";
import { requirementsSchema, resumeContentSchema, type Requirement, type ResumeContent } from "./resumes.schemas.js";

async function getOwned(userId: string, id: string) {
  const resume = await repo.find(userId, id);
  if (!resume) throw new AppError(404, "NOT_FOUND", "Currículo não encontrado.");
  return resume;
}

export async function generateResume(userId: string, jobId: string) {
  const job = await getJob(userId, jobId); // 404 se a vaga não for do usuário
  const user = await usersRepository.findById(userId);
  if (!user) throw new AppError(404, "NOT_FOUND", "Usuário não encontrado.");

  const profile = await getFullProfile(userId);
  if (profile.experiences.length + profile.educations.length + profile.skills.length === 0) {
    throw new AppError(
      422,
      "PROFILE_EMPTY",
      "Preencha seu perfil (experiência, formação ou competências) antes de gerar um currículo.",
    );
  }

  const ai = await requestAiResume(job, profile);

  // Cópia fixa dos dados de contato no momento da geração (não vão para a IA).
  const contact = {
    name: user.name ?? "",
    email: user.email,
    phone: profile.profile?.phone ?? null,
    location: profile.profile?.location ?? null,
    linkedinUrl: profile.profile?.linkedinUrl ?? null,
    githubUrl: profile.profile?.githubUrl ?? null,
    websiteUrl: profile.profile?.websiteUrl ?? null,
  };

  const { content, requirements, language } = assembleResume(ai.output, profile, contact);

  const created = await repo.create({
    userId,
    jobPostingId: job.id,
    language,
    model: ai.model,
    inputTokens: ai.inputTokens,
    outputTokens: ai.outputTokens,
    content,
    requirements,
  });
  if (requirements.length === 0) return created;

  // Avaliação de compatibilidade pela IA logo após gerar, para o currículo já abrir com a nota.
  // Se falhar, o currículo é entregue mesmo assim e o usuário pode avaliar pelo botão.
  try {
    return await repo.saveReview(created.id, await evaluateResume(job, content, requirements));
  } catch (error) {
    console.error("Avaliação automática após gerar falhou:", error instanceof Error ? error.message : error);
    return created;
  }
}

export const getResume = getOwned;

export async function listResumes(userId: string, jobId: string) {
  await getJob(userId, jobId);
  return repo.listByJob(userId, jobId);
}

export async function saveResumeContent(userId: string, id: string, content: ResumeContent) {
  await getOwned(userId, id);
  return repo.updateContent(id, content);
}

/**
 * "Reavaliar com IA": avalia o conteúdo SALVO contra os requisitos já identificados e guarda só a
 * última avaliação. Não altera o currículo nem cobra crédito.
 */
export async function reviewResume(userId: string, id: string) {
  const resume = await getOwned(userId, id);
  const content = resumeContentSchema.parse(resume.content);
  const requirements = requirementsSchema.parse(resume.requirements);
  if (requirements.length === 0) {
    throw new AppError(422, "NO_REQUIREMENTS", "Nenhum requisito foi identificado nesta vaga para avaliar.");
  }
  const job = await getJob(userId, resume.jobPostingId);
  return repo.saveReview(id, await evaluateResume(job, content, requirements));
}

/** Chama a IA e monta a avaliação a salvar (trechos conferidos contra o currículo). */
async function evaluateResume(
  job: { title: string; company: string; description: string },
  content: ResumeContent,
  requirements: Requirement[],
) {
  const resumeText = resumeTextForReview(content);
  const ai = await requestReviewAi({ job, requirements, resumeText, today: new Date().toISOString().slice(0, 7) });
  return {
    contentHash: reviewContentHash(content),
    evaluatedAt: new Date().toISOString(),
    model: ai.model,
    inputTokens: ai.inputTokens,
    outputTokens: ai.outputTokens,
    items: buildReviewItems(ai.output, requirements, resumeText),
  };
}

export type ExportFormat = "pdf" | "docx";

const MIME_TYPES: Record<ExportFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/**
 * Gera o arquivo do currículo. Exige liberação (ResumeUnlock): sem ela, 402.
 * Não cobra nada: o crédito é gasto só ao liberar, e baixar de novo é grátis.
 * Usa a última versão SALVA do conteúdo.
 */
export async function exportResume(userId: string, id: string, format: ExportFormat) {
  const resume = await getOwned(userId, id);
  if (!resume.unlock) {
    throw new AppError(402, "RESUME_LOCKED", "Libere este currículo com 1 crédito para baixar.");
  }

  const content = resumeContentSchema.parse(resume.content);
  const job = await getJob(userId, resume.jobPostingId);

  const file =
    format === "pdf"
      ? await renderResumePdf(content, resume.language)
      : await renderResumeDocx(content, resume.language);

  return {
    file,
    mimeType: MIME_TYPES[format],
    fileName: exportFileName(displayName(content.contact), job.title, resume.language, format),
  };
}

export async function deleteResume(userId: string, id: string) {
  await getOwned(userId, id);
  await repo.delete(id);
}
