import { z } from "zod";

/** "" (ou só espaços) vira null antes de validar. */
export const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

/** Texto opcional: vazio vira null. */
export const optionalText = (max: number) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(max, `Use no máximo ${max} caracteres.`)
      .nullish()
      .transform((value) => value ?? null),
  );

export const requiredText = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Campo obrigatório.")
    .max(max, `Use no máximo ${max} caracteres.`);

export const optionalUrl = z.preprocess(
  emptyToNull,
  z
    .url({ protocol: /^https?$/, error: "Informe uma URL válida, começando com http:// ou https://." })
    .max(2048)
    .nullish()
    .transform((value) => value ?? null),
);
