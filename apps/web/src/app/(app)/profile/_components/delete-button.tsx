"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import { deleteItemAction } from "../actions";

type DeleteButtonProps = {
  kind: "experiences" | "educations" | "skills" | "languages" | "achievements";
  id: string;
  label: string;
  confirmMessage?: string;
  variant?: "text" | "chip";
  /** Texto do botão (padrão: "Excluir"). */
  text?: string;
};

export function DeleteButton({ kind, id, label, confirmMessage, variant = "text", text = "Excluir" }: DeleteButtonProps) {
  const [state, action, pending] = useActionState(deleteItemAction, idleState);

  return (
    <form action={action} className="inline">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={label}
        onClick={(event) => {
          if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
        }}
        className={
          variant === "chip"
            ? "ml-1 rounded-full px-1 text-muted hover:text-danger disabled:opacity-50"
            : "text-sm font-medium text-danger hover:underline disabled:opacity-50"
        }
      >
        {variant === "chip" ? "×" : pending ? (text === "Remover" ? "Removendo..." : "Excluindo...") : text}
      </button>
      {state.status === "error" && (
        <span role="alert" className="ml-2 text-xs text-danger">
          {state.message}
        </span>
      )}
    </form>
  );
}
