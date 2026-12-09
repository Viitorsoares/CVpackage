/** Escala de proficiência (CEFR + nativo), do menor para o maior. */
export const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

/** Posição na escala: serve para comparar ("B2" atende um requisito que pede "B1"). */
export const levelRank = (level: LanguageLevel) => LANGUAGE_LEVELS.indexOf(level);

export const LEVEL_LABELS: Record<LanguageLevel, { pt: string; en: string }> = {
  A1: { pt: "Iniciante (A1)", en: "Beginner (A1)" },
  A2: { pt: "Básico (A2)", en: "Elementary (A2)" },
  B1: { pt: "Intermediário (B1)", en: "Intermediate (B1)" },
  B2: { pt: "Intermediário avançado (B2)", en: "Upper intermediate (B2)" },
  C1: { pt: "Avançado (C1)", en: "Advanced (C1)" },
  C2: { pt: "Proficiente (C2)", en: "Proficient (C2)" },
  NATIVE: { pt: "Nativo", en: "Native" },
};
