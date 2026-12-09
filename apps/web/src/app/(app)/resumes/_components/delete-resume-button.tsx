"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import { deleteResumeAction } from "../actions";

export function DeleteResumeButton({ id, jobId }: { id: string; jobId: string }) {
  const [state, action, pending] = useActionState(deleteResumeAction, idleState);

  return (
    <form action={action} className="inline-flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="jobId" value={jobId} />
      <button
        type="submit"
        disabled={pending}
        onClick={(event) => {
          if (!window.confirm("Excluir esta versão do currículo? Esta ação não pode ser desfeita.")) {
            event.preventDefault();
          }
        }}
        className="rounded-lg border border-danger/40 px-3 py-1.5 text-sm font-medium text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
      >
        {pending ? "Excluindo..." : "Excluir esta versão"}
      </button>
      {state.status === "error" && <span role="alert" className="text-xs text-danger">{state.message}</span>}
    </form>
  );
}
