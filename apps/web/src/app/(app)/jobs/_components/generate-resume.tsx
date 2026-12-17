"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { SparklesIcon } from "@/components/sparkles-icon";
import { idleState } from "@/lib/form-state";
import { generateResumeAction } from "../../resumes/actions";

function GenerateButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-lg bg-cobalt px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
    >
      <SparklesIcon className={`size-4 ${pending ? "animate-pulse" : ""}`} />
      {pending ? "Gerando currículo..." : label}
    </button>
  );
}

function PendingNote() {
  const { pending } = useFormStatus();
  return (
    <p role="status" aria-live="polite" className="text-sm text-muted">
      {pending ? "A IA está montando o currículo e avaliando a compatibilidade com a vaga. Isso pode levar até dois minutos; mantenha esta página aberta." : ""}
    </p>
  );
}

export function GenerateResume({ jobId, label = "Gerar currículo" }: { jobId: string; label?: string }) {
  const [state, action] = useActionState(generateResumeAction, idleState);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="jobId" value={jobId} />
      <GenerateButton label={label} />
      <PendingNote />

      {state.status === "error" && (
        <p role="alert" className="text-sm text-danger">
          {state.message}{" "}
          {state.code === "PROFILE_EMPTY" && (
            <Link href="/profile" className="font-medium underline">
              Ir para o perfil
            </Link>
          )}
        </p>
      )}

      <p className="max-w-prose text-xs text-muted">
        Ao gerar, a descrição da vaga e o conteúdo profissional do seu perfil (experiências, formação e
        competências, sem nome, e-mail e telefone) são enviados a um serviço de IA de terceiros (Anthropic)
        para montar o currículo.
      </p>
    </form>
  );
}
