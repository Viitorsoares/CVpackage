"use client";

import { useActionState, useEffect, useState } from "react";
import { idleState } from "@/lib/form-state";
import type { ApiExperience } from "@/lib/api-client";
import { formatPeriod } from "@/lib/format";
import { saveExperienceAction } from "../actions";
import { DeleteButton } from "./delete-button";
import { Card, Field, FormMessage, SubmitButton, secondaryButton } from "@/components/form-ui";

function ExperienceForm({ item, onDone }: { item?: ApiExperience; onDone: () => void }) {
  const [state, action] = useActionState(saveExperienceAction, idleState);
  const [current, setCurrent] = useState(item ? item.endDate === null : false);

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4 rounded-lg border border-line bg-paper p-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cargo" name="role" state={state} defaultValue={item?.role} required maxLength={120} />
        <Field label="Empresa" name="company" state={state} defaultValue={item?.company} required maxLength={120} />
      </div>
      <Field label="Localização" name="location" state={state} defaultValue={item?.location ?? ""} maxLength={120} placeholder="Cidade, UF ou Remoto" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Início" name="startDate" type="month" state={state} defaultValue={item?.startDate} required placeholder="AAAA-MM" />
        <Field label="Término" name="endDate" type="month" state={state} defaultValue={item?.endDate ?? ""} disabled={current} placeholder="AAAA-MM" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="current" checked={current} onChange={(e) => setCurrent(e.target.checked)} className="size-4 accent-cobalt" />
        Trabalho aqui atualmente
      </label>
      <Field label="Conquistas e responsabilidades" name="highlights" state={state} defaultValue={item?.highlights.join("\n")} multiline rows={5} hint="Uma por linha. Prefira resultados concretos, com números quando possível." />
      <Field label="Tecnologias usadas neste cargo" name="technologies" state={state} defaultValue={item?.technologies.join(", ")} hint="Separadas por vírgula. Ex.: TypeScript, PostgreSQL, Docker" />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{item ? "Salvar alterações" : "Adicionar experiência"}</SubmitButton>
        <button type="button" onClick={onDone} className={secondaryButton}>Cancelar</button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function ExperienceSection({ items }: { items: ApiExperience[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <Card
      title="Experiência"
      description="Mais recentes primeiro."
      action={editing === null ? <button type="button" onClick={() => setEditing("new")} className={secondaryButton}>Adicionar</button> : undefined}
    >
      <div className="space-y-4">
        {editing === "new" && <ExperienceForm onDone={close} />}

        {items.length === 0 && editing !== "new" && (
          <p className="text-sm text-muted">Nenhuma experiência ainda. Adicione seu cargo mais recente para começar.</p>
        )}

        {items.map((item) =>
          editing === item.id ? (
            <ExperienceForm key={item.id} item={item} onDone={close} />
          ) : (
            <article key={item.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-medium">{item.role}</h3>
                  <p className="text-sm text-muted">
                    {item.company}
                    {item.location ? ` · ${item.location}` : ""} · {formatPeriod(item.startDate, item.endDate)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <button type="button" onClick={() => setEditing(item.id)} className="font-medium text-cobalt hover:underline">Editar</button>
                  <DeleteButton kind="experiences" id={item.id} label={`Excluir experiência em ${item.company}`} confirmMessage="Excluir esta experiência?" />
                </div>
              </div>
              {item.highlights.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                  {item.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                </ul>
              )}
              {item.technologies.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Tecnologias">
                  {item.technologies.map((tech) => (
                    <li key={tech} className="rounded-full bg-cobalt/10 px-2.5 py-0.5 text-xs font-medium text-cobalt-dark">{tech}</li>
                  ))}
                </ul>
              )}
            </article>
          ),
        )}
      </div>
    </Card>
  );
}
