import type { Metadata } from "next";
import Link from "next/link";
import { loadJob } from "@/lib/load-job";
import { JobForm } from "../../_components/job-form";

export const metadata: Metadata = { title: "Editar vaga" };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await loadJob(id);

  return (
    <>
      <Link href={`/jobs/${job.id}`} className="text-sm font-medium text-cobalt hover:underline">← Voltar para a vaga</Link>
      <div className="mt-4">
        <JobForm job={job} />
      </div>
    </>
  );
}
