"use client";

import Link from "next/link";
import { useActionState } from "react";
import { creditsLabel } from "@/lib/credits-format";
import { idleState } from "@/lib/form-state";
import { unlockResumeAction } from "../actions";

type Props = { id: string; unlocked: boolean; balance: number | null; cost: number };

/** Faixa de status do download: liberado, ou prévia com botão para liberar por crédito. */
export function UnlockResume({ id, unlocked, balance, cost }: Props) {
  const [state, action, pending] = useActionState(unlockResumeAction, idleState);

  if (unlocked) {
    return (
      <div role="status" className="rounded-xl border border-pass/40 bg-pass/5 px-5 py-4 text-sm">
        <p className="font-medium text-pass">Currículo liberado para download.</p>
        <p className="mt-0.5 text-muted">
          Baixe em PDF ou DOCX pelos botões abaixo, quantas vezes quiser, sem novo custo. O arquivo usa a última
          versão salva, com as suas edições.
        </p>
      </div>
    );
  }

  const canPay = balance !== null && balance >= cost;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white px-5 py-4 text-sm">
      <div>
        <p className="font-medium">Este currículo está em prévia.</p>
        <p className="mt-0.5 text-muted">
          Libere o download por {creditsLabel(cost)}
          {balance !== null && <> (seu saldo: {creditsLabel(balance)})</>}. Cada versão é liberada separadamente.
        </p>
        {state.status === "error" && (
          <p role="alert" className="mt-1 text-danger">
            {state.message}{" "}
            {state.code === "INSUFFICIENT_CREDITS" && (
              <Link href="/credits" className="font-medium underline">Ver créditos</Link>
            )}
          </p>
        )}
      </div>

      {canPay ? (
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            disabled={pending}
            onClick={(event) => {
              if (!window.confirm(`Usar ${creditsLabel(cost)} para liberar o download desta versão?`)) {
                event.preventDefault();
              }
            }}
            className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
          >
            {pending ? "Liberando..." : `Liberar download (${creditsLabel(cost)})`}
          </button>
        </form>
      ) : (
        <Link
          href="/credits"
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-ink"
        >
          Comprar créditos
        </Link>
      )}
    </div>
  );
}
