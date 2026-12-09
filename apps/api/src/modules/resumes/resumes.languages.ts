import { LANGUAGE_LEVELS, LEVEL_LABELS, levelRank, type LanguageLevel } from "../../lib/language-levels.js";

type ResumeLanguage = { name: string; level: LanguageLevel };

const words = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Nomes de idioma em português e inglês apontam para a mesma chave. */
const LANGUAGE_WORDS: Record<string, string> = {
  ingles: "ingles", english: "ingles",
  espanhol: "espanhol", spanish: "espanhol", castelhano: "espanhol",
  frances: "frances", french: "frances",
  alemao: "alemao", german: "alemao",
  italiano: "italiano", italian: "italiano",
  japones: "japones", japanese: "japones",
  mandarim: "chines", chines: "chines", chinese: "chines",
  portugues: "portugues", portuguese: "portugues",
  libras: "libras",
};

function languageKey(name: string) {
  const tokens = words(name);
  for (const token of tokens) {
    const key = LANGUAGE_WORDS[token];
    if (key) return key;
  }
  return tokens.join("");
}

/** Nível pedido pela vaga ("Inglês avançado" => C1). Sem palavra de nível, qualquer nível serve. */
function requiredLevel(tokens: string[]): LanguageLevel | null {
  const has = (...list: string[]) => list.some((word) => tokens.includes(word));
  const cefr = tokens.find((token) => /^[abc][12]$/.test(token));
  if (cefr) return cefr.toUpperCase() as LanguageLevel;
  if (has("nativo", "nativa", "native", "materna")) return "NATIVE";
  if (has("proficiente", "proficient")) return "C2";
  if ((has("intermediario", "intermediaria") && has("avancado", "avancada")) || (has("upper") && has("intermediate"))) return "B2";
  if (has("fluente", "fluencia", "fluent", "fluency", "avancado", "avancada", "advanced")) return "C1";
  if (has("intermediario", "intermediaria", "intermediate")) return "B1";
  if (has("basico", "basica", "basic", "elementary")) return "A2";
  if (has("iniciante", "beginner")) return "A1";
  return null;
}

export type LanguageCheck =
  | { status: "unrelated" } // o requisito não fala de nenhum idioma cadastrado
  | { status: "met"; label: string } // idioma cadastrado e nível suficiente
  | { status: "below" }; // idioma cadastrado, mas o nível é menor que o pedido

/**
 * Compara um nome de requisito ("Inglês avançado", "English B2") com os idiomas do currículo.
 * Aqui o nível é conhecido (escolhido pelo usuário), então a comparação é exata:
 * "Intermediário (B1)" NÃO atende "Inglês avançado", mas "Avançado (C1)" atende "Inglês intermediário".
 */
export function checkLanguage(languages: ResumeLanguage[], requirementName: string): LanguageCheck {
  const tokens = words(requirementName);
  const mentioned = new Set(tokens.map((token) => LANGUAGE_WORDS[token]).filter(Boolean));
  const language = languages.find((item) => mentioned.has(languageKey(item.name)));
  if (!language) return { status: "unrelated" };

  const needed = requiredLevel(tokens);
  if (needed !== null && levelRank(language.level) < levelRank(needed)) return { status: "below" };
  return { status: "met", label: `${language.name} · ${LEVEL_LABELS[language.level].pt}` };
}

export { LANGUAGE_LEVELS };
