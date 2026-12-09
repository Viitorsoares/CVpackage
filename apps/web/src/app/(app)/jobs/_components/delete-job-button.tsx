"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import { deleteJobAction } from "../actions";

export function DeleteJobButton({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(deleteJobAction, idleState);

  return (
    <form action={action} className="inline-flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        onClick={(event) => {
          if (!window.confirm(`Excluir a vaga "${title}"? Esta ação não pode ser desfeita.`)) {
            event.preventDefault();
          }
        }}
        className="rounded-lg border border-danger/40 px-3 py-1.5 text-sm font-medium text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
      >
        {pending ? "Excluindo..." : "Excluir"}
      </button>
      {state.status === "error" && (
        <span role="alert" className="text-xs text-danger">{state.message}</span>
      )}
    </form>
  );
}
