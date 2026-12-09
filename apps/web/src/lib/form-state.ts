export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** Código estável do erro da API (ex.: PROFILE_EMPTY), para a tela reagir. */
  code?: string;
  fieldErrors?: Record<string, string>;
  /** Valores enviados, devolvidos em caso de erro para não perder o que foi digitado. */
  values?: Record<string, string>;
};

export const idleState: FormState = { status: "idle" };
