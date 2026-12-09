import type { Request, Response } from "express";
import { getUserId } from "../../middlewares/current-user.js";
import { jobIdParamsSchema, jobSchema } from "./jobs.schemas.js";
import * as service from "./jobs.service.js";

type Job = Awaited<ReturnType<typeof service.createJob>>;

const PREVIEW_LENGTH = 220;

/** Trecho para a listagem: espaços colapsados e cortado em ~220 caracteres. */
function preview(description: string) {
  const flat = description.replace(/\s+/g, " ").trim();
  return flat.length > PREVIEW_LENGTH ? `${flat.slice(0, PREVIEW_LENGTH).trimEnd()}…` : flat;
}

const summaryDto = (job: Job) => ({
  id: job.id,
  title: job.title,
  company: job.company,
  location: job.location,
  workMode: job.workMode,
  createdAt: job.createdAt,
  preview: preview(job.description),
});

const jobDto = (job: Job) => ({
  id: job.id,
  title: job.title,
  company: job.company,
  location: job.location,
  workMode: job.workMode,
  sourceUrl: job.sourceUrl,
  description: job.description,
  createdAt: job.createdAt,
  updatedAt: job.updatedAt,
});

export async function listJobs(_req: Request, res: Response) {
  const jobs = await service.listJobs(getUserId(res));
  res.json({ jobs: jobs.map(summaryDto) });
}

export async function getJob(req: Request, res: Response) {
  const { id } = jobIdParamsSchema.parse(req.params);
  res.json({ job: jobDto(await service.getJob(getUserId(res), id)) });
}

export async function postJob(req: Request, res: Response) {
  const job = await service.createJob(getUserId(res), jobSchema.parse(req.body));
  res.status(201).json({ job: jobDto(job) });
}

export async function putJob(req: Request, res: Response) {
  const { id } = jobIdParamsSchema.parse(req.params);
  const job = await service.updateJob(getUserId(res), id, jobSchema.parse(req.body));
  res.json({ job: jobDto(job) });
}

export async function removeJob(req: Request, res: Response) {
  const { id } = jobIdParamsSchema.parse(req.params);
  await service.deleteJob(getUserId(res), id);
  res.status(204).end();
}
