import { z } from "zod";
import { emptyToNull, optionalText, optionalUrl, requiredText } from "../../lib/zod-fields.js";

const workMode = z.preprocess(
  emptyToNull,
  z
    .enum(["REMOTE", "HYBRID", "ONSITE"], { error: "Modalidade inválida." })
    .nullish()
    .transform((value) => value ?? null),
);

export const jobSchema = z.object({
  title: requiredText(160),
  company: requiredText(120),
  location: optionalText(120),
  workMode,
  sourceUrl: optionalUrl,
  description: z
    .string()
    .trim()
    .min(20, "Cole a descrição completa da vaga (mínimo de 20 caracteres).")
    .max(20000, "A descrição aceita até 20.000 caracteres."),
});

export const jobIdParamsSchema = z.object({ id: z.uuid() });

export type JobInput = z.infer<typeof jobSchema>;
