"use client";

import { useState, useTransition } from "react";
import type { ApiAiReview } from "@/lib/api-client";
import { reviewResumeAction } from "../actions";

function Score({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="mt-3 h-2 overflow-hidden rounded-full bg-line"
    >
      <div className="h-full rounded-full bg-pass" style={{ width: `${percent}%` }} />
    </div>
  );
}

type ReviewItem = ApiAiReview["items"][number];

const GROUPS = [
  { status: "NOT_MET", title: "Não atendidos", dot: "bg-danger" },
  { status: "PARTIAL", title: "Atendidos em parte", dot: "bg-cobalt" },
  { status: "MET", title: "Atendidos", dot: "bg-pass" },
] as const;

function ReviewList({ items, dot }: { items: ReviewItem[]; dot: string }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.name} className="flex gap-3 text-sm">
          <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${dot}`} />
          <div>
            <p className="font-medium">
              {item.name}
              {item.importance === "REQUIRED" && <span className="font-normal text-muted"> · obrigatório</span>}
            </p>
            {item.reason && <p className="text-muted">{item.reason}</p>}
            {item.evidence && (
              <blockquote className="mt-1 border-l-2 border-line pl-2 text-xs italic text-muted">“{item.evidence}”</blockquote>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Avaliação feita pela IA (a única forma de compatibilidade mostrada ao usuário). */
function AiCompat({ review }: { review: ApiAiReview }) {
  const count = (status: ReviewItem["status"]) => review.items.filter((item) => item.status === status).length;
  const evaluatedAt = new Date(review.evaluatedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return (
    <>
      {review.percent !== null && <Score percent={review.percent} label="Compatibilidade avaliada pela IA" />}
      <p className="mt-2 text-sm text-muted">
        De {review.items.length} requisitos: {count("MET")} atendidos, {count("PARTIAL")} em parte e {count("NOT_MET")} não
        atendidos. Atendido em parte vale meio ponto.
      </p>

      <div className="mt-5 space-y-5">
        {GROUPS.map((group) => {
          const items = review.items.filter((item) => item.status === group.status);
          if (items.length === 0) return null;
          return (
            <div key={group.status}>
              <h3 className="mb-2 text-sm font-semibold">{group.title}</h3>
              <ReviewList items={items} dot={group.dot} />
            </div>
          );
        })}
      </div>

      <p className="mt-5 text-xs text-muted">
        Avaliado pela IA em <span suppressHydrationWarning>{evaluatedAt}</span>. A IA julga pelo sentido e cita o trecho
        do currículo que comprova cada requisito, mas pode errar. Seu currículo não é alterado.
      </p>
    </>
  );
}

type Props = { resumeId: string; requirementsCount: number; aiReview: ApiAiReview | null; dirty: boolean };

export function CompatPanel({ resumeId, requirementsCount, aiReview, dirty }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canReview = requirementsCount > 0;

  function review() {
    setError(null);
    startTransition(async () => {
      const state = await reviewResumeAction(resumeId);
      if (state.status === "error") setError(state.message ?? "Não foi possível avaliar. Tente novamente.");
    });
  }

  return (
    <section aria-labelledby="compat" className="rounded-xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="compat" className="font-display text-xl font-semibold">Compatibilidade com a vaga</h2>
          {aiReview && (
            <span className="rounded-full bg-cobalt/10 px-2 py-0.5 text-xs font-medium text-cobalt">Avaliado por IA</span>
          )}
        </div>
        {aiReview && aiReview.percent !== null && (
          <p className="font-display text-3xl font-semibold text-ink">{aiReview.percent}%</p>
        )}
      </div>

      {aiReview?.stale && (
        <p role="status" className="mt-3 rounded-lg border border-cobalt/30 bg-cobalt/5 p-3 text-sm">
          O currículo mudou desde a última avaliação. A nota abaixo pode não refletir as suas edições: reavalie para
          atualizar.
        </p>
      )}

      {aiReview ? (
        <AiCompat review={aiReview} />
      ) : canReview ? (
        <p className="mt-2 text-sm text-muted">
          Clique em “Avaliar com IA” para ver o quanto seu currículo atende a vaga. A IA julga cada requisito pelo
          sentido e mostra o trecho do currículo que o comprova.
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">Nenhum requisito foi identificado nesta vaga.</p>
      )}

      {canReview && (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={review}
            disabled={pending || dirty}
            className="rounded-lg border border-cobalt px-4 py-2 text-sm font-medium text-cobalt transition-colors hover:bg-cobalt hover:text-white disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-cobalt"
          >
            {pending ? "Avaliando..." : aiReview ? "Reavaliar com IA" : "Avaliar com IA"}
          </button>
          <p className="text-xs text-muted">
            {dirty
              ? "Salve as alterações antes de avaliar."
              : pending
                ? "A avaliação pode levar até um minuto."
                : "A IA julga cada requisito pelo sentido. Até 3 avaliações a cada 5 minutos."}
          </p>
          {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
        </div>
      )}
    </section>
  );
}
