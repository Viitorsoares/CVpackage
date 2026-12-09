/** Escala de proficiência (CEFR + nativo). Mesma ordem e códigos da API. */
export const LANGUAGE_LEVELS = [
  { value: "A1", label: "Iniciante", description: "Compreende e utiliza expressões básicas." },
  { value: "A2", label: "Básico", description: "Consegue se comunicar em situações simples." },
  { value: "B1", label: "Intermediário", description: "Consegue conversar sobre assuntos familiares." },
  { value: "B2", label: "Intermediário avançado", description: "Consegue se comunicar com autonomia." },
  { value: "C1", label: "Avançado", description: "Utiliza o idioma com fluência em contextos profissionais e acadêmicos." },
  { value: "C2", label: "Proficiente", description: "Domina o idioma em praticamente todos os contextos." },
  { value: "NATIVE", label: "Nativo", description: "Idioma aprendido como língua materna." },
] as const;

export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number]["value"];

/** "B2 · Intermediário avançado" (o nível Nativo não tem código CEFR). */
export function levelText(level: LanguageLevel) {
  const item = LANGUAGE_LEVELS.find((entry) => entry.value === level);
  if (!item) return level;
  return level === "NATIVE" ? item.label : `${level} · ${item.label}`;
}

/** Texto do nível no currículo, no idioma do próprio currículo. */
const EN_LABELS: Record<LanguageLevel, string> = {
  A1: "Beginner (A1)", A2: "Elementary (A2)", B1: "Intermediate (B1)", B2: "Upper intermediate (B2)",
  C1: "Advanced (C1)", C2: "Proficient (C2)", NATIVE: "Native",
};
export function resumeLevelText(level: LanguageLevel, language: string) {
  if (language === "en") return EN_LABELS[level];
  const item = LANGUAGE_LEVELS.find((entry) => entry.value === level);
  if (!item) return level;
  return level === "NATIVE" ? item.label : `${item.label} (${level})`;
}
