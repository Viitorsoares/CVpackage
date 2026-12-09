import type { Metadata } from "next";
import Link from "next/link";
import { JobForm } from "../_components/job-form";

export const metadata: Metadata = { title: "Nova vaga" };

export default function NewJobPage() {
  return (
    <>
      <Link href="/jobs" className="text-sm font-medium text-cobalt hover:underline">← Vagas</Link>
      <div className="mt-4">
        <JobForm />
      </div>
    </>
  );
}
