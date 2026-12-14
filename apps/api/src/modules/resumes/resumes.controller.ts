import type { Request, Response } from "express";
import { getUserId } from "../../middlewares/current-user.js";
import { computeCompat } from "./resumes.compat.js";
import { reviewView } from "./resumes.review.js";
import {
  exportQuerySchema,
  jobIdParamsSchema,
  requirementsSchema,
  resumeContentSchema,
  resumeIdParamsSchema,
} from "./resumes.schemas.js";
import * as service from "./resumes.service.js";

type Resume = Awaited<ReturnType<typeof service.generateResume>>;

function resumeDto(row: Resume) {
  const content = resumeContentSchema.parse(row.content);
  const requirements = requirementsSchema.parse(row.requirements);
  return {
    id: row.id,
    jobPostingId: row.jobPostingId,
    language: row.language,
    model: row.model,
    content,
    requirements,
    compat: computeCompat(content, requirements),
    aiReview: reviewView(row.aiReview, content, requirements),
    unlocked: row.unlock !== null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function generate(req: Request, res: Response) {
  const { jobId } = jobIdParamsSchema.parse(req.params);
  const resume = await service.generateResume(getUserId(res), jobId);
  res.status(201).json({ resume: resumeDto(resume) });
}

export async function list(req: Request, res: Response) {
  const { jobId } = jobIdParamsSchema.parse(req.params);
  const resumes = await service.listResumes(getUserId(res), jobId);
  res.json({
    resumes: resumes.map(({ unlock, ...summary }) => ({ ...summary, unlocked: unlock !== null })),
  });
}

export async function get(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  res.json({ resume: resumeDto(await service.getResume(getUserId(res), id)) });
}

export async function save(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  const content = resumeContentSchema.parse(req.body);
  res.json({ resume: resumeDto(await service.saveResumeContent(getUserId(res), id, content)) });
}

export async function review(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  res.json({ resume: resumeDto(await service.reviewResume(getUserId(res), id)) });
}

export async function exportFile(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  const { format } = exportQuerySchema.parse(req.query);
  const { file, mimeType, fileName } = await service.exportResume(getUserId(res), id, format);

  res.setHeader("Content-Type", mimeType);
  // Nome já é só ASCII (exportFileName); aspas não aparecem nele.
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.send(file);
}

export async function remove(req: Request, res: Response) {
  const { id } = resumeIdParamsSchema.parse(req.params);
  await service.deleteResume(getUserId(res), id);
  res.status(204).end();
}
