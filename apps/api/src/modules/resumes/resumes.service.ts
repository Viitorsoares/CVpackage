import { AppError } from "../../lib/app-error.js";
import { getJob } from "../jobs/jobs.service.js";
import { getFullProfile } from "../profile/profile.service.js";
import { usersRepository } from "../users/users.repository.js";
import { assembleResume } from "./resumes.assemble.js";
import { requestAiResume } from "./resumes.ai.js";
import { resumesRepository as repo } from "./resumes.repository.js";
import type { ResumeContent } from "./resumes.schemas.js";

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

  return repo.create({
    userId,
    jobPostingId: job.id,
    language,
    model: ai.model,
    inputTokens: ai.inputTokens,
    outputTokens: ai.outputTokens,
    content,
    requirements,
  });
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

export async function deleteResume(userId: string, id: string) {
  await getOwned(userId, id);
  await repo.delete(id);
}
