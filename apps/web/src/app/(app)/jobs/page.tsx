import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { apiFetch, type ApiJobSummary } from "@/lib/api-client";
import { getAuthToken } from "@/lib/current-user";
import { formatDate, workModeLabels } from "@/lib/format";

export const metadata: Metadata = { title: "Vagas" };

const primaryLink =
  "inline-block rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark";

export default async function JobsPage() {
  const token = await getAuthToken();
  if (!token) redirect("/sign-in");

  let jobs: ApiJobSummary[];
  try {
    jobs = (await apiFetch<{ jobs: ApiJobSummary[] }>("/api/jobs", token)).jobs;
  } catch (error) {
    console.error("Falha ao carregar /api/jobs:", error);
    return (
      <div role="alert" className="rounded-xl border border-danger/40 bg-white p-6">
        <h1 className="font-display text-2xl font-semibold">Não foi possível carregar suas vagas</h1>
        <p className="mt-2 text-muted">Confirme que a API está em execução e tente de novo.</p>
        <Link href="/jobs" className={`${primaryLink} mt-5`}>Tentar de novo</Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">Vagas</h1>
          <p className="mt-3 max-w-prose text-lg text-muted">
            Guarde as descrições das vagas que te interessam.
          </p>
        </div>
        <Link href="/jobs/new" className={primaryLink}>Nova vaga</Link>
      </div>

      {jobs.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-white p-8 text-center">
          <h2 className="font-display text-xl font-semibold">Nenhuma vaga cadastrada</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Cole a descrição de uma vaga para começar. Ela será a base para adaptar seu currículo.
          </p>
          <Link href="/jobs/new" className={`${primaryLink} mt-5`}>Cadastrar primeira vaga</Link>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.id}`} className="block rounded-xl border border-line bg-white p-5 transition-colors hover:border-cobalt">
                <h2 className="font-display text-lg font-semibold">{job.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {[job.company, job.location, job.workMode && workModeLabels[job.workMode]]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-3 line-clamp-2 text-sm">{job.preview}</p>
                <p className="mt-3 text-xs text-muted">Cadastrada em {formatDate(job.createdAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
