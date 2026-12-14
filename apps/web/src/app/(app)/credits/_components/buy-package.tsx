"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import { createPixAction } from "../actions";

export function BuyPackage({ packageId }: { packageId: string }) {
  const [state, action, pending] = useActionState(createPixAction, idleState);

  return (
    <form action={action} className="mt-5 space-y-2">
      <input type="hidden" name="packageId" value={packageId} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-cobalt px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
      >
        {pending ? "Gerando Pix..." : "Pagar com Pix"}
      </button>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-danger">{state.message}</p>
      )}
    </form>
  );
}
