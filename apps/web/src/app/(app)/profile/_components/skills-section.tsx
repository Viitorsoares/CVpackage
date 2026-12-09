"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import type { ApiSkill } from "@/lib/api-client";
import { addSkillAction } from "../actions";
import { DeleteButton } from "./delete-button";
import { Card, Field, FormMessage, SubmitButton } from "@/components/form-ui";

function SuggestionChip({ name }: { name: string }) {
  const [, action, pending] = useActionState(addSkillAction, idleState);
  return (
    <form action={action}>
      <input type="hidden" name="name" value={name} />
      <button type="submit" disabled={pending} className="rounded-full border border-dashed border-cobalt/50 px-2.5 py-0.5 text-xs font-medium text-cobalt-dark hover:bg-cobalt/10 disabled:opacity-50">
        + {name}
      </button>
    </form>
  );
}

export function SkillsSection({ items, suggestions }: { items: ApiSkill[]; suggestions: string[] }) {
  const [state, action] = useActionState(addSkillAction, idleState);

  return (
    <Card title="Competências" description="O que você domina, independente de cargo.">
      {items.length === 0 ? (
        <p className="mb-5 text-sm text-muted">Nenhuma competência ainda.</p>
      ) : (
        <ul className="mb-5 flex flex-wrap gap-2" aria-label="Competências">
          {items.map((skill) => (
            <li key={skill.id} className="flex items-center rounded-full bg-ink/6 py-0.5 pl-3 pr-1.5 text-sm">
              {skill.name}
              {skill.category && <span className="ml-2 text-xs text-muted">{skill.category}</span>}
              <DeleteButton kind="skills" id={skill.id} label={`Remover ${skill.name}`} variant="chip" />
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 text-xs text-muted">Usadas nas suas experiências e ainda fora das competências:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((name) => <SuggestionChip key={name} name={name} />)}
          </div>
        </div>
      )}

      <form action={action} className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Nova competência" name="name" state={state} maxLength={60} required />
        <Field label="Categoria (opcional)" name="category" state={state} maxLength={40} placeholder="Ex.: Backend" />
        <div className="sm:pt-[1.65rem]"><SubmitButton>Adicionar</SubmitButton></div>
        <div className="sm:col-span-3"><FormMessage state={state} /></div>
      </form>
    </Card>
  );
}
