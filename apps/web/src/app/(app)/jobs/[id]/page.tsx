import type { Metadata } from "next";
import Link from "next/link";
import { apiFetch, type ApiResumeSummary } from "@/lib/api-client";
import { getAuthToken } from "@/lib/current-user";
import { formatDate, workModeLabels } from "@/lib/format";
import { loadJob } from "@/lib/load-job";
import { DeleteJobButton } from "../_components/delete-job-button";
import { GenerateResume } from "../_components/generate-resume";

export const metadata: Metadata = { title: "Vaga" };

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await loadJob(id);

  let resumes: ApiResumeSummary[] = [];
  try {
    const token = await getAuthToken();
    if (token) {
      resumes = (await apiFetch<{ resumes: ApiResumeSummary[] }>(`/api/jobs/${job.id}/resumes`, token)).resumes;
    }
  } catch (error) {
    console.error("Falha ao listar currículos:", error);
  }

  let sourceHost: string | null = null;
  if (job.sourceUrl) {
    try {
      sourceHost = new URL(job.sourceUrl).hostname;
    } catch {
      sourceHost = null;
    }
  }

  return (
    <>
      <Link href="/jobs" className="text-sm font-medium text-cobalt hover:underline">← Vagas</Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{job.title}</h1>
          <p className="mt-2 text-muted">
            {[job.company, job.location, job.workMode && workModeLabels[job.workMode]]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/jobs/${job.id}/edit`} className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:border-ink">
            Editar
          </Link>
          <DeleteJobButton id={job.id} title={job.title} />
        </div>
      </div>

      {job.sourceUrl && sourceHost && (
        <p className="mt-4 text-sm">
          <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-cobalt hover:underline">
            Abrir vaga em {sourceHost} ↗
          </a>
        </p>
      )}

      <section aria-labelledby="resume" className="mt-8 rounded-xl border border-cobalt/30 bg-white p-6">
        <h2 id="resume" className="font-display text-xl font-semibold">Currículo para esta vaga</h2>
        <p className="mt-1 text-sm text-muted">
          Gerado a partir do seu perfil e adaptado ao que a vaga pede. Você pode editar o resultado.
        </p>
        {resumes.length > 0 && (
          <ul className="mt-4 divide-y divide-line text-sm">
            {resumes.map((resume) => (
              <li key={resume.id} className="flex items-center justify-between gap-4 py-2.5">
                <span>{new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(resume.createdAt))}</span>
                <Link href={`/resumes/${resume.id}`} className="font-medium text-cobalt hover:underline">Abrir</Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5">
          <GenerateResume jobId={job.id} label={resumes.length > 0 ? "Gerar nova versão" : "Gerar currículo"} />
        </div>
      </section>

      <section aria-labelledby="description" className="mt-6 rounded-xl border border-line bg-white p-6">
        <h2 id="description" className="font-display text-xl font-semibold">Descrição</h2>
        {/* Texto puro: React escapa o conteúdo, e whitespace-pre-wrap preserva as quebras de linha. */}
        <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{job.description}</div>
      </section>

      <p className="mt-4 text-xs text-muted">Cadastrada em {formatDate(job.createdAt)}</p>
    </>
  );
}
