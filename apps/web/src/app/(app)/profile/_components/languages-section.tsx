"use client";

import { useActionState, useEffect, useState } from "react";
import { idleState } from "@/lib/form-state";
import type { ApiLanguage } from "@/lib/api-client";
import { LANGUAGE_LEVELS, levelText, type LanguageLevel } from "@/lib/language-levels";
import { saveLanguageAction } from "../actions";
import { DeleteButton } from "./delete-button";
import { Card, FormMessage, SubmitButton, errorFor, inputClass, secondaryButton, valueOf } from "@/components/form-ui";

const SUGGESTED = ["Português", "Inglês", "Espanhol", "Francês", "Alemão", "Italiano", "Japonês", "Mandarim", "Libras"];

/** Legenda dos níveis, sempre visível junto ao formulário para o usuário saber o que escolher. */
function LevelGuide({ selected }: { selected: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <h3 className="text-sm font-semibold">Entenda os níveis</h3>
      <dl className="mt-3 space-y-2">
        {LANGUAGE_LEVELS.map((level) => (
          <div
            key={level.value}
            className={`grid gap-x-3 rounded-md px-2 py-1.5 text-sm sm:grid-cols-[9rem_1fr] ${selected === level.value ? "bg-cobalt/10" : ""}`}
          >
            <dt className="font-medium">
              {level.value === "NATIVE" ? level.label : `${level.value} · ${level.label}`}
            </dt>
            <dd className="text-muted">{level.description}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function LanguageForm({ item, onDone }: { item?: ApiLanguage; onDone: () => void }) {
  const [state, action] = useActionState(saveLanguageAction, idleState);
  const [level, setLevel] = useState<string>(item?.level ?? "");
  const levelError = errorFor(state, "level");
  const current = LANGUAGE_LEVELS.find((entry) => entry.value === level);
  const formId = item?.id ?? "new";

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4 rounded-lg border border-line bg-paper p-4">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`name-${formId}`} className="mb-1.5 block text-sm font-medium">
            Idioma<span className="text-danger"> *</span>
          </label>
          <input
            id={`name-${formId}`}
            name="name"
            list="language-suggestions"
            defaultValue={valueOf(state, "name", item?.name ?? "")}
            maxLength={40}
            required
            placeholder="Ex.: Inglês"
            className={inputClass}
            aria-invalid={errorFor(state, "name") ? true : undefined}
          />
          <datalist id="language-suggestions">
            {SUGGESTED.map((name) => <option key={name} value={name} />)}
          </datalist>
          {errorFor(state, "name") && <p className="mt-1 text-xs text-danger">{errorFor(state, "name")}</p>}
        </div>

        <div>
          <label htmlFor={`level-${formId}`} className="mb-1.5 block text-sm font-medium">
            Nível<span className="text-danger"> *</span>
          </label>
          <select
            id={`level-${formId}`}
            name="level"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            required
            className={inputClass}
            aria-invalid={levelError ? true : undefined}
            aria-describedby={`level-help-${formId}`}
          >
            <option value="" disabled>Selecione o nível</option>
            {LANGUAGE_LEVELS.map((entry) => (
              <option key={entry.value} value={entry.value}>{levelText(entry.value)}</option>
            ))}
          </select>
          <p id={`level-help-${formId}`} className={`mt-1 text-xs ${levelError ? "text-danger" : "text-muted"}`}>
            {levelError ?? (current ? current.description : "Escolha o nível que melhor descreve você hoje.")}
          </p>
        </div>
      </div>

      <LevelGuide selected={level} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>{item ? "Salvar alterações" : "Adicionar idioma"}</SubmitButton>
        <button type="button" onClick={onDone} className={secondaryButton}>Cancelar</button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function LanguagesSection({ items }: { items: ApiLanguage[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <Card
      title="Idiomas"
      description="Escolha o nível de cada idioma conforme a escala abaixo. Seja realista: as vagas costumam pedir um nível mínimo."
      action={editing === null ? <button type="button" onClick={() => setEditing("new")} className={secondaryButton}>Adicionar</button> : undefined}
    >
      <div className="space-y-4">
        {editing === "new" && <LanguageForm onDone={close} />}

        {items.length === 0 && editing !== "new" && (
          <p className="text-sm text-muted">Nenhum idioma ainda. Inclua também o português, se a vaga pedir.</p>
        )}

        {items.map((item) =>
          editing === item.id ? (
            <LanguageForm key={item.id} item={item} onDone={close} />
          ) : (
            <article key={item.id} className="flex items-start justify-between gap-4 border-b border-line pb-4 last:border-0 last:pb-0">
              <div>
                <h3 className="font-medium">{item.name}</h3>
                <p className="text-sm text-muted">
                  {levelText(item.level as LanguageLevel)} · {LANGUAGE_LEVELS.find((entry) => entry.value === item.level)?.description}
                </p>
              </div>
              <div className="flex shrink-0 gap-3 text-sm">
                <button type="button" onClick={() => setEditing(item.id)} className="font-medium text-cobalt hover:underline">Editar</button>
                <DeleteButton kind="languages" id={item.id} label={`Remover ${item.name}`} confirmMessage={`Remover o idioma ${item.name}?`} />
              </div>
            </article>
          ),
        )}
      </div>
    </Card>
  );
}
