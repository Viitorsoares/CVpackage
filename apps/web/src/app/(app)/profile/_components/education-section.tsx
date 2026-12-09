"use client";

import { useActionState, useEffect, useState } from "react";
import { idleState } from "@/lib/form-state";
import type { ApiEducation } from "@/lib/api-client";
import { formatPeriod } from "@/lib/format";
import { saveEducationAction } from "../actions";
import { DeleteButton } from "./delete-button";
import { Card, Field, FormMessage, SubmitButton, secondaryButton } from "@/components/form-ui";

function EducationForm({ item, onDone }: { item?: ApiEducation; onDone: () => void }) {
  const [state, action] = useActionState(saveEducationAction, idleState);
  const [current, setCurrent] = useState(item ? item.endDate === null : false);

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4 rounded-lg border border-line bg-paper p-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <Field label="Instituição" name="institution" state={state} defaultValue={item?.institution} required maxLength={160} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Grau" name="degree" state={state} defaultValue={item?.degree} required maxLength={120} placeholder="Ex.: Bacharelado" />
        <Field label="Curso" name="fieldOfStudy" state={state} defaultValue={item?.fieldOfStudy} required maxLength={120} placeholder="Ex.: Ciência da Computação" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início" name="startDate" type="month" state={state} defaultValue={item?.startDate} required placeholder="AAAA-MM" />
        <Field label="Término" name="endDate" type="month" state={state} defaultValue={item?.endDate ?? ""} disabled={current} placeholder="AAAA-MM" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="current" checked={current} onChange={(e) => setCurrent(e.target.checked)} className="size-4 accent-cobalt" />
        Em andamento
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{item ? "Salvar alterações" : "Adicionar formação"}</SubmitButton>
        <button type="button" onClick={onDone} className={secondaryButton}>Cancelar</button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function EducationSection({ items }: { items: ApiEducation[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <Card
      title="Formação"
      action={editing === null ? <button type="button" onClick={() => setEditing("new")} className={secondaryButton}>Adicionar</button> : undefined}
    >
      <div className="space-y-4">
        {editing === "new" && <EducationForm onDone={close} />}

        {items.length === 0 && editing !== "new" && (
          <p className="text-sm text-muted">Nenhuma formação ainda. Inclua graduação, curso técnico ou outra formação relevante.</p>
        )}

        {items.map((item) =>
          editing === item.id ? (
            <EducationForm key={item.id} item={item} onDone={close} />
          ) : (
            <article key={item.id} className="flex items-start justify-between gap-4 border-b border-line pb-4 last:border-0 last:pb-0">
              <div>
                <h3 className="font-medium">{item.degree} em {item.fieldOfStudy}</h3>
                <p className="text-sm text-muted">{item.institution} · {formatPeriod(item.startDate, item.endDate)}</p>
              </div>
              <div className="flex shrink-0 gap-3 text-sm">
                <button type="button" onClick={() => setEditing(item.id)} className="font-medium text-cobalt hover:underline">Editar</button>
                <DeleteButton kind="educations" id={item.id} label={`Excluir formação em ${item.institution}`} confirmMessage="Excluir esta formação?" />
              </div>
            </article>
          ),
        )}
      </div>
    </Card>
  );
}
