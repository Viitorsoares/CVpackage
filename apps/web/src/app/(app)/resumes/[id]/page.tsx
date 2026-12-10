import type { Metadata } from "next";
import Link from "next/link";
import { apiFetch, type ApiResumeSummary } from "@/lib/api-client";
import { getWallet } from "@/lib/credits";
import { getAuthToken } from "@/lib/current-user";
import { loadJob } from "@/lib/load-job";
import { loadResume } from "@/lib/load-resume";
import { GenerateResume } from "../../jobs/_components/generate-resume";
import { DeleteResumeButton } from "../_components/delete-resume-button";
import { ResumeWorkspace } from "../_components/resume-workspace";
import { UnlockResume } from "../_components/unlock-resume";

export const metadata: Metadata = { title: "Currículo" };

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default async function ResumePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [resume, wallet] = await Promise.all([loadResume(id), getWallet()]);
  const job = await loadJob(resume.jobPostingId);

  let versions: ApiResumeSummary[] = [];
  try {
    const token = await getAuthToken();
    if (token) {
      versions = (await apiFetch<{ resumes: ApiResumeSummary[] }>(`/api/jobs/${job.id}/resumes`, token)).resumes;
    }
  } catch (error) {
    console.error("Falha ao listar versões:", error);
  }

  return (
    <>
      <Link href={`/jobs/${job.id}`} className="text-sm font-medium text-cobalt hover:underline">← {job.title}</Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Currículo</h1>
      <p className="mt-2 text-muted">Para {job.title} · {job.company}</p>

      <div className="mt-8 space-y-6">
        <UnlockResume
          key={`${resume.id}-${resume.unlocked}`}
          id={resume.id}
          unlocked={resume.unlocked}
          balance={wallet?.balance ?? null}
          cost={wallet?.unlockCost ?? 1}
        />
        <ResumeWorkspace key={resume.id} resume={resume} />
      </div>

      <section aria-labelledby="versions" className="mt-10 rounded-xl border border-line bg-white p-6">
        <h2 id="versions" className="font-display text-xl font-semibold">Versões desta vaga</h2>
        <ul className="mt-4 divide-y divide-line text-sm">
          {versions.map((version) => (
            <li key={version.id} className="flex items-center justify-between gap-4 py-2.5">
              <span>
                {dateTime.format(new Date(version.createdAt))}
                {version.unlocked && (
                  <span className="ml-2 rounded-full bg-pass/10 px-2 py-0.5 text-xs font-medium text-pass">Liberado</span>
                )}
              </span>
              {version.id === resume.id ? (
                <span className="text-xs font-medium text-muted">Versão aberta</span>
              ) : (
                <Link href={`/resumes/${version.id}`} className="font-medium text-cobalt hover:underline">Abrir</Link>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <GenerateResume jobId={job.id} label="Gerar nova versão" />
          <DeleteResumeButton id={resume.id} jobId={job.id} />
        </div>
        <p className="mt-4 text-xs text-muted">
          Gerar de novo cria uma nova versão e mantém as anteriores, com as suas edições.
        </p>
      </section>
    </>
  );
}
