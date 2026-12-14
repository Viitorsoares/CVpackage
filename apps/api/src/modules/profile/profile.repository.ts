import { prisma } from "../../lib/prisma.js";
import type {
  AchievementInput,
  EducationInput,
  ExperienceInput,
  LanguageInput,
  ProfileInput,
  SkillInput,
} from "./profile.schemas.js";

/**
 * Toda consulta de item filtra por { id, userId }: assim um usuário nunca
 * lê, altera ou apaga o registro de outro, mesmo conhecendo o id.
 */
export const profileRepository = {
  getProfile: (userId: string) => prisma.profile.findUnique({ where: { userId } }),
  saveProfile: (userId: string, data: ProfileInput) =>
    prisma.profile.upsert({ where: { userId }, create: { userId, ...data }, update: data }),

  listExperiences: (userId: string) =>
    prisma.experience.findMany({ where: { userId }, orderBy: { startDate: "desc" } }),
  findExperience: (userId: string, id: string) =>
    prisma.experience.findFirst({ where: { id, userId } }),
  createExperience: (userId: string, data: ExperienceInput) =>
    prisma.experience.create({ data: { userId, ...data } }),
  updateExperience: (id: string, data: ExperienceInput) =>
    prisma.experience.update({ where: { id }, data }),
  deleteExperience: (id: string) => prisma.experience.delete({ where: { id } }),

  listEducations: (userId: string) =>
    prisma.education.findMany({ where: { userId }, orderBy: { startDate: "desc" } }),
  findEducation: (userId: string, id: string) =>
    prisma.education.findFirst({ where: { id, userId } }),
  createEducation: (userId: string, data: EducationInput) =>
    prisma.education.create({ data: { userId, ...data } }),
  updateEducation: (id: string, data: EducationInput) =>
    prisma.education.update({ where: { id }, data }),
  deleteEducation: (id: string) => prisma.education.delete({ where: { id } }),

  listSkills: (userId: string) =>
    prisma.skill.findMany({ where: { userId }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
  findSkillByName: (userId: string, name: string) =>
    prisma.skill.findFirst({ where: { userId, name: { equals: name, mode: "insensitive" } } }),
  findSkill: (userId: string, id: string) => prisma.skill.findFirst({ where: { id, userId } }),
  createSkill: (userId: string, data: SkillInput) =>
    prisma.skill.create({ data: { userId, ...data } }),
  deleteSkill: (id: string) => prisma.skill.delete({ where: { id } }),

  listLanguages: (userId: string) =>
    prisma.language.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
  findLanguage: (userId: string, id: string) => prisma.language.findFirst({ where: { id, userId } }),
  findLanguageByName: (userId: string, name: string) =>
    prisma.language.findFirst({ where: { userId, name: { equals: name, mode: "insensitive" } } }),
  createLanguage: (userId: string, data: LanguageInput) =>
    prisma.language.create({ data: { userId, ...data } }),
  updateLanguage: (id: string, data: LanguageInput) => prisma.language.update({ where: { id }, data }),
  deleteLanguage: (id: string) => prisma.language.delete({ where: { id } }),

  listAchievements: (userId: string) =>
    prisma.achievement.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
  countAchievements: (userId: string) => prisma.achievement.count({ where: { userId } }),
  findAchievement: (userId: string, id: string) => prisma.achievement.findFirst({ where: { id, userId } }),
  createAchievement: (userId: string, data: AchievementInput) =>
    prisma.achievement.create({ data: { userId, ...data } }),
  updateAchievement: (id: string, data: AchievementInput) => prisma.achievement.update({ where: { id }, data }),
  deleteAchievement: (id: string) => prisma.achievement.delete({ where: { id } }),
};
