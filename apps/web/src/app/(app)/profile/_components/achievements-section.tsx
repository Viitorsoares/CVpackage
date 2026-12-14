"use client";

import { useActionState, useEffect, useState } from "react";
import type { AchievementType, ApiAchievement } from "@/lib/api-client";
import { idleState } from "@/lib/form-state";
import { saveAchievementAction } from "../actions";
import { DeleteButton } from "./delete-button";
import { Card, Field, FormMessage, SubmitButton, errorFor, inputClass, secondaryButton, valueOf } from "@/components/form-ui";

export const ACHIEVEMENT_TYPE_LABELS: Record<AchievementType, string> = {
  COURSE: "Curso",
  CERTIFICATE: "Certificado",
};

function AchievementForm({ item, onDone }: { item?: ApiAchievement; onDone: () => void }) {
  const [state, action] = useActionState(saveAchievementAction, idleState);
  const typeError = errorFor(state, "type");

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4 rounded-lg border border-line bg-paper p-4">
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="grid items-start gap-4 sm:grid-cols-[12rem_1fr]">
        <div>
          <label htmlFor="achievement-type" className="mb-1.5 block text-sm font-medium">
            Tipo<span className="text-danger"> *</span>
          </label>
          <select
            id="achievement-type"
            name="type"
            required
            defaultValue={valueOf(state, "type", item?.type ?? "")}
            className={inputClass}
            aria-invalid={typeError ? true : undefined}
            aria-describedby={typeError ? "achievement-type-error" : undefined}
          >
            <option value="" disabled>Selecione</option>
            <option value="COURSE">{ACHIEVEMENT_TYPE_LABELS.COURSE}</option>
            <option value="CERTIFICATE">{ACHIEVEMENT_TYPE_LABELS.CERTIFICATE}</option>
          </select>
          {typeError && <p id="achievement-type-error" className="mt-1 text-xs text-danger">{typeError}</p>}
        </div>

        <Field
          label="Título"
          name="title"
          state={state}
          defaultValue={item?.title ?? ""}
          required
          maxLength={160}
          placeholder="Ex.: AWS Certified Cloud Practitioner"
        />
      </div>

      <Field
        label="Descrição"
        name="description"
        state={state}
        defaultValue={item?.description ?? ""}
        multiline
        rows={3}
        maxLength={1000}
        hint="Opcional. Ex.: instituição, carga horária ou o que você aprendeu."
      />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{item ? "Salvar alterações" : "Adicionar"}</SubmitButton>
        <button type="button" onClick={onDone} className={secondaryButton}>Cancelar</button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function AchievementsSection({ items }: { items: ApiAchievement[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <Card
      title="Conquistas e certificados"
      description="Cursos e certificados que você concluiu. Todos entram no currículo, com os relacionados à vaga em primeiro lugar."
      action={editing === null ? <button type="button" onClick={() => setEditing("new")} className={secondaryButton}>Adicionar</button> : undefined}
    >
      <div className="space-y-4">
        {editing === "new" && <AchievementForm onDone={close} />}

        {items.length === 0 && editing !== "new" && (
          <p className="text-sm text-muted">Nenhum curso ou certificado ainda.</p>
        )}

        {items.map((item) =>
          editing === item.id ? (
            <AchievementForm key={item.id} item={item} onDone={close} />
          ) : (
            <article key={item.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{ACHIEVEMENT_TYPE_LABELS[item.type]}</p>
              <h3 className="mt-0.5 font-medium">{item.title}</h3>
              {item.description && <p className="mt-1 whitespace-pre-line text-sm text-muted">{item.description}</p>}
              <div className="mt-3 flex gap-4 text-sm">
                <button type="button" onClick={() => setEditing(item.id)} className="font-medium text-cobalt hover:underline">Editar</button>
                <DeleteButton
                  kind="achievements"
                  id={item.id}
                  text="Remover"
                  label={`Remover ${item.title}`}
                  confirmMessage={`Remover "${item.title}"?`}
                />
              </div>
            </article>
          ),
        )}
      </div>
    </Card>
  );
}
