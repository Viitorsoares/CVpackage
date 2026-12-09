import { AppError } from "../../lib/app-error.js";
import { jobsRepository as repo } from "./jobs.repository.js";
import type { JobInput } from "./jobs.schemas.js";

async function getOwned(userId: string, id: string) {
  const job = await repo.find(userId, id);
  if (!job) throw new AppError(404, "NOT_FOUND", "Vaga não encontrada.");
  return job;
}

export const listJobs = (userId: string) => repo.list(userId);
export const getJob = getOwned;
export const createJob = (userId: string, data: JobInput) => repo.create(userId, data);

export async function updateJob(userId: string, id: string, data: JobInput) {
  await getOwned(userId, id);
  return repo.update(id, data);
}

export async function deleteJob(userId: string, id: string) {
  await getOwned(userId, id);
  await repo.delete(id);
}
