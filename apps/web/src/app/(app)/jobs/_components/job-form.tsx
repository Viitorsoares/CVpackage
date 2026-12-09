"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Card, Field, FormMessage, SelectField, SubmitButton, secondaryButton } from "@/components/form-ui";
import type { ApiJob } from "@/lib/api-client";
import { idleState } from "@/lib/form-state";
import { workModeLabels } from "@/lib/format";
import { saveJobAction } from "../actions";

const workModeOptions = [
  { value: "", label: "Não informado" },
  { value: "REMOTE", label: workModeLabels.REMOTE },
  { value: "HYBRID", label: workModeLabels.HYBRID },
  { value: "ONSITE", label: workModeLabels.ONSITE },
];

export function JobForm({ job }: { job?: ApiJob }) {
  const [state, action] = useActionState(saveJobAction, idleState);

  return (
    <Card title={job ? "Editar vaga" : "Nova vaga"}>
      <form action={action} className="space-y-4">
        {job && <input type="hidden" name="id" value={job.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Título da vaga" name="title" state={state} defaultValue={job?.title} required maxLength={160} placeholder="Ex.: Desenvolvedor Backend Pleno" />
          <Field label="Empresa" name="company" state={state} defaultValue={job?.company} required maxLength={120} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Localização" name="location" state={state} defaultValue={job?.location ?? ""} maxLength={120} placeholder="Cidade, UF" />
          <SelectField label="Modalidade" name="workMode" state={state} defaultValue={job?.workMode ?? ""} options={workModeOptions} />
        </div>
        <Field label="Link da vaga" name="sourceUrl" type="url" state={state} defaultValue={job?.sourceUrl ?? ""} placeholder="https://" hint="Opcional. Fica apenas como referência; o texto da vaga você cola abaixo." />
        <Field label="Descrição da vaga" name="description" state={state} defaultValue={job?.description} required multiline rows={14} maxLength={20000} hint="Cole o texto completo: responsabilidades, requisitos e diferenciais." />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>{job ? "Salvar alterações" : "Cadastrar vaga"}</SubmitButton>
          <Link href={job ? `/jobs/${job.id}` : "/jobs"} className={secondaryButton}>Cancelar</Link>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
