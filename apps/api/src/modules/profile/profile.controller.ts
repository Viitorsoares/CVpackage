import type { Request, Response } from "express";
import { getUserId } from "../../middlewares/current-user.js";
import {
  achievementSchema,
  educationSchema,
  experienceSchema,
  idParamsSchema,
  importConfirmSchema,
  languageSchema,
  profileSchema,
  skillSchema,
} from "./profile.schemas.js";
import { confirmImport, readResumeFile } from "./profile.import.js";
import * as service from "./profile.service.js";
import { AppError } from "../../lib/app-error.js";

/** Datas são guardadas como dia 1; a API as expõe como "YYYY-MM". */
const toMonth = (date: Date | null) => (date ? date.toISOString().slice(0, 7) : null);

const experienceDto = (item: Awaited<ReturnType<typeof service.createExperience>>) => ({
  id: item.id,
  company: item.company,
  role: item.role,
  location: item.location,
  startDate: toMonth(item.startDate),
  endDate: toMonth(item.endDate),
  highlights: item.highlights,
  technologies: item.technologies,
});

const educationDto = (item: Awaited<ReturnType<typeof service.createEducation>>) => ({
  id: item.id,
  institution: item.institution,
  degree: item.degree,
  fieldOfStudy: item.fieldOfStudy,
  startDate: toMonth(item.startDate),
  endDate: toMonth(item.endDate),
});

const skillDto = (item: Awaited<ReturnType<typeof service.createSkill>>) => ({
  id: item.id,
  name: item.name,
  category: item.category,
});

const languageDto = (item: Awaited<ReturnType<typeof service.createLanguage>>) => ({
  id: item.id,
  name: item.name,
  level: item.level,
});

const achievementDto = (item: Awaited<ReturnType<typeof service.createAchievement>>) => ({
  id: item.id,
  type: item.type,
  title: item.title,
  description: item.description,
});

const profileDto =(item: Awaited<ReturnType<typeof service.saveProfile>> | null) => ({
  headline: item?.headline ?? null,
  summary: item?.summary ?? null,
  phone: item?.phone ?? null,
  location: item?.location ?? null,
  linkedinUrl: item?.linkedinUrl ?? null,
  githubUrl: item?.githubUrl ?? null,
  websiteUrl: item?.websiteUrl ?? null,
});

export async function getProfile(_req: Request, res: Response) {
  const data = await service.getFullProfile(getUserId(res));
  res.json({
    profile: profileDto(data.profile),
    experiences: data.experiences.map(experienceDto),
    educations: data.educations.map(educationDto),
    skills: data.skills.map(skillDto),
    languages: data.languages.map(languageDto),
    achievements: data.achievements.map(achievementDto),
  });
}

export async function putProfile(req: Request, res: Response) {
  const saved = await service.saveProfile(getUserId(res), profileSchema.parse(req.body));
  res.json({ profile: profileDto(saved) });
}

export async function postExperience(req: Request, res: Response) {
  const item = await service.createExperience(getUserId(res), experienceSchema.parse(req.body));
  res.status(201).json({ experience: experienceDto(item) });
}

export async function putExperience(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  const item = await service.updateExperience(getUserId(res), id, experienceSchema.parse(req.body));
  res.json({ experience: experienceDto(item) });
}

export async function removeExperience(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  await service.deleteExperience(getUserId(res), id);
  res.status(204).end();
}

export async function postEducation(req: Request, res: Response) {
  const item = await service.createEducation(getUserId(res), educationSchema.parse(req.body));
  res.status(201).json({ education: educationDto(item) });
}

export async function putEducation(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  const item = await service.updateEducation(getUserId(res), id, educationSchema.parse(req.body));
  res.json({ education: educationDto(item) });
}

export async function removeEducation(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  await service.deleteEducation(getUserId(res), id);
  res.status(204).end();
}

export async function postSkill(req: Request, res: Response) {
  const item = await service.createSkill(getUserId(res), skillSchema.parse(req.body));
  res.status(201).json({ skill: skillDto(item) });
}

export async function removeSkill(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  await service.deleteSkill(getUserId(res), id);
  res.status(204).end();
}

export async function postLanguage(req: Request, res: Response) {
  const item = await service.createLanguage(getUserId(res), languageSchema.parse(req.body));
  res.status(201).json({ language: languageDto(item) });
}

export async function putLanguage(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  const item = await service.updateLanguage(getUserId(res), id, languageSchema.parse(req.body));
  res.json({ language: languageDto(item) });
}

export async function removeLanguage(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  await service.deleteLanguage(getUserId(res), id);
  res.status(204).end();
}

export async function postAchievement(req: Request, res: Response) {
  const item = await service.createAchievement(getUserId(res), achievementSchema.parse(req.body));
  res.status(201).json({ achievement: achievementDto(item) });
}

export async function putAchievement(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  const item = await service.updateAchievement(getUserId(res), id, achievementSchema.parse(req.body));
  res.json({ achievement: achievementDto(item) });
}

export async function removeAchievement(req: Request, res: Response) {
  const { id } = idParamsSchema.parse(req.params);
  await service.deleteAchievement(getUserId(res), id);
  res.status(204).end();
}

/** Recebe o arquivo como bytes (application/octet-stream). Devolve um rascunho; nada é salvo. */
export async function importResume(req: Request, res: Response) {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new AppError(400, "FILE_REQUIRED", "Envie o currículo em PDF ou DOCX.");
  }
  res.json({ draft: await readResumeFile(req.body) });
}

export async function postImportConfirm(req: Request, res: Response) {
  res.json(await confirmImport(getUserId(res), importConfirmSchema.parse(req.body)));
}
