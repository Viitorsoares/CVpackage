import { AppError } from "../../lib/app-error.js";
import { profileRepository as repo } from "./profile.repository.js";
import { MAX_ACHIEVEMENTS } from "./profile.schemas.js";
import type {
  AchievementInput,
  EducationInput,
  ExperienceInput,
  LanguageInput,
  ProfileInput,
  SkillInput,
} from "./profile.schemas.js";

const notFound = () => new AppError(404, "NOT_FOUND", "Item não encontrado.");

function required<T>(item: T | null): T {
  if (!item) throw notFound();
  return item;
}

export async function getFullProfile(userId: string) {
  const [profile, experiences, educations, skills, languages, achievements] = await Promise.all([
    repo.getProfile(userId),
    repo.listExperiences(userId),
    repo.listEducations(userId),
    repo.listSkills(userId),
    repo.listLanguages(userId),
    repo.listAchievements(userId),
  ]);
  return { profile, experiences, educations, skills, languages, achievements };
}

export const saveProfile = (userId: string, data: ProfileInput) => repo.saveProfile(userId, data);

export const createExperience = (userId: string, data: ExperienceInput) =>
  repo.createExperience(userId, data);

export async function updateExperience(userId: string, id: string, data: ExperienceInput) {
  required(await repo.findExperience(userId, id));
  return repo.updateExperience(id, data);
}

export async function deleteExperience(userId: string, id: string) {
  required(await repo.findExperience(userId, id));
  await repo.deleteExperience(id);
}

export const createEducation = (userId: string, data: EducationInput) =>
  repo.createEducation(userId, data);

export async function updateEducation(userId: string, id: string, data: EducationInput) {
  required(await repo.findEducation(userId, id));
  return repo.updateEducation(id, data);
}

export async function deleteEducation(userId: string, id: string) {
  required(await repo.findEducation(userId, id));
  await repo.deleteEducation(id);
}

export async function createSkill(userId: string, data: SkillInput) {
  if (await repo.findSkillByName(userId, data.name)) {
    throw new AppError(409, "SKILL_EXISTS", "Você já tem essa competência.");
  }
  return repo.createSkill(userId, data);
}

export async function deleteSkill(userId: string, id: string) {
  required(await repo.findSkill(userId, id));
  await repo.deleteSkill(id);
}

export async function createLanguage(userId: string, data: LanguageInput) {
  if (await repo.findLanguageByName(userId, data.name)) {
    throw new AppError(409, "LANGUAGE_EXISTS", "Você já cadastrou esse idioma. Edite o nível dele na lista.");
  }
  return repo.createLanguage(userId, data);
}

export async function updateLanguage(userId: string, id: string, data: LanguageInput) {
  required(await repo.findLanguage(userId, id));
  const sameName = await repo.findLanguageByName(userId, data.name);
  if (sameName && sameName.id !== id) {
    throw new AppError(409, "LANGUAGE_EXISTS", "Você já cadastrou esse idioma.");
  }
  return repo.updateLanguage(id, data);
}

export async function deleteLanguage(userId: string, id: string) {
  required(await repo.findLanguage(userId, id));
  await repo.deleteLanguage(id);
}

export async function createAchievement(userId: string, data: AchievementInput) {
  if ((await repo.countAchievements(userId)) >= MAX_ACHIEVEMENTS) {
    throw new AppError(
      422,
      "ACHIEVEMENT_LIMIT",
      `Você pode cadastrar até ${MAX_ACHIEVEMENTS} cursos e certificados. Remova algum para adicionar outro.`,
    );
  }
  return repo.createAchievement(userId, data);
}

export async function updateAchievement(userId: string, id: string, data: AchievementInput) {
  required(await repo.findAchievement(userId, id));
  return repo.updateAchievement(id, data);
}

export async function deleteAchievement(userId: string, id: string) {
  required(await repo.findAchievement(userId, id));
  await repo.deleteAchievement(id);
}
