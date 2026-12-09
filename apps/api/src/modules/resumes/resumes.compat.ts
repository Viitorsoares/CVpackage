import { canonicalName, conceptTokens, normalizeKey } from "../../lib/tech-aliases.js";
import type { Requirement, ResumeContent } from "./resumes.schemas.js";
import { checkLanguage } from "./resumes.languages.js";

// Requisitos genéricos que um termo específico comprova ("PostgreSQL" => "Banco de dados relacional").
const GENERIC_COVERED_BY: { generic: string[]; terms: string[] }[] = [
  {
    generic: ["banco de dados relacional", "bancos de dados relacionais", "banco relacional", "bancos relacionais", "relational database"],
    terms: ["PostgreSQL", "MySQL", "SQL Server", "SQLite", "MariaDB"],
  },
  {
    generic: ["banco de dados nao relacional", "bancos de dados nao relacionais", "banco nao relacional", "nosql"],
    terms: ["MongoDB", "Redis", "DynamoDB", "Cassandra", "Firestore"],
  },
  {
    generic: ["linguagem de programacao", "linguagens de programacao", "linguagem de programacao orientada a objetos", "programming language", "programming languages"],
    terms: ["JavaScript", "TypeScript", "Java", "Python", "C#", "PHP", "Go", "Ruby", "Kotlin", "Swift", "C++", "Rust", "Dart"],
  },
  {
    generic: ["framework front end", "frameworks front end", "biblioteca front end", "framework javascript", "frameworks javascript", "front end framework"],
    terms: ["React", "Vue", "Angular", "Svelte", "Next.js", "Nuxt", "Solid"],
  },
  {
    generic: ["framework back end", "frameworks back end", "back end framework"],
    terms: ["Express", "NestJS", "Spring", "Django", "Flask", "FastAPI", "Laravel", "Rails", ".NET"],
  },
];
const keyOf = (value: string) => normalizeKey(canonicalName(value));
const GENERIC_KEYS = GENERIC_COVERED_BY.map((group) => ({
  generic: new Set(group.generic.map(keyOf)),
  terms: new Set(group.terms.map(keyOf)),
}));

const namesOf = (requirement: Requirement) => [requirement.name, ...requirement.alternatives];

function termCoversName(term: string, requirement: Requirement, name: string) {
  const termKey = keyOf(term);
  const nameKey = keyOf(name);
  if (termKey === nameKey) return true;
  if (GENERIC_KEYS.some((group) => group.generic.has(nameKey) && group.terms.has(termKey))) return true;
  if (requirement.category !== "SOFT_SKILL" && requirement.category !== "LANGUAGE") return false;

  const termTokens = conceptTokens(term);
  const nameTokens = conceptTokens(name);
  if (termTokens.length === 0 || nameTokens.length === 0) return false;

  const nameInTerm = nameTokens.every((word) => termTokens.includes(word));
  if (requirement.category === "LANGUAGE") return nameInTerm;
  return nameInTerm || termTokens.every((word) => nameTokens.includes(word));
}

/**
 * Um termo do currículo (competência ou tecnologia) cobre um requisito (ou UMA de suas alternativas) quando:
 *  - os nomes padronizados são iguais ("NodeJS" = "Node.js"); ou
 *  - o requisito é genérico e o termo é um caso dele ("PostgreSQL" => "Banco de dados relacional"); ou
 *  - competência comportamental: as palavras principais de um contêm as do outro; ou
 *  - idioma: o termo contém todas as palavras do requisito ("Inglês avançado" cobre "Inglês").
 *    O contrário NÃO vale: o nível importa.
 * Tecnologias exigem nome igual, para "Java" não casar com "JavaScript".
 */
export function termCoversRequirement(term: string, requirement: Requirement) {
  return namesOf(requirement).some((name) => termCoversName(term, requirement, name));
}

/** Frases do texto livre do currículo (resumo, conquistas, formação...), cada uma com suas palavras principais. */
function buildUnits(content: ResumeContent) {
  const units: Set<string>[] = [];
  const add = (text: string | null | undefined) => {
    if (!text) return;
    // O ponto só encerra a frase quando vem seguido de espaço ou do fim: "Next.js" e "Node.js" ficam inteiros.
    for (const sentence of text.split(/[.!?]+(?=\s|$)|[;\n]+/)) {
      const tokens = conceptTokens(sentence);
      if (tokens.length > 0) units.push(new Set(tokens));
    }
  };

  add(content.headline);
  add(content.summary);
  for (const skill of content.skills) add(skill);
  for (const experience of content.experiences) {
    add(experience.role);
    for (const bullet of experience.bullets) add(bullet);
    for (const tech of experience.technologies) add(tech);
  }
  for (const education of content.educations) add(`${education.degree} ${education.fieldOfStudy}`);
  return units;
}

/**
 * Indicador de compatibilidade, calculado pelo código (sem IA). Um requisito conta como atendido se
 * (1) algum termo do currículo o cobre (ou a uma de suas alternativas), ou (2) todas as palavras
 * principais de ALGUM dos seus nomes aparecem juntas numa mesma frase do currículo.
 * "matchedName" informa qual nome foi atendido: nos requisitos com alternativas, é o que o currículo
 * comprova (ex.: o seu curso), e a tela mostra esse nome em vez da lista inteira.
 * Compara palavras: não entende sentido e não verifica se uma formação foi concluída.
 */
export function computeCompat(content: ResumeContent, requirements: Requirement[]) {
  const candidates = [...content.skills, ...content.experiences.flatMap((e) => e.technologies)];
  const units = buildUnits(content);

  const foundInText = (name: string) => {
    const tokens = conceptTokens(canonicalName(name));
    // Nomes de 1-2 letras ("Go", "R") não são buscados em texto livre: viram falso positivo.
    if (tokens.length === 0 || !tokens.some((token) => token.length > 2)) return false;
    return units.some((unit) => tokens.every((token) => unit.has(token)));
  };

  const matched: (Requirement & { matchedName: string })[] = [];
  const missing: Requirement[] = [];
  for (const requirement of requirements) {
    // O primeiro nome (o requisito ou uma de suas alternativas) que o currículo comprova.
    let matchedName: string | undefined;
    for (const name of namesOf(requirement)) {
      // Idioma cadastrado com nível: a comparação é exata e vale no lugar da busca por palavras.
      const language = checkLanguage(content.languages, name);
      if (language.status === "met") {
        matchedName = language.label;
        break;
      }
      if (language.status === "below") continue;

      if (candidates.some((term) => termCoversName(term, requirement, name)) || foundInText(name)) {
        matchedName = name;
        break;
      }
    }
    if (matchedName === undefined) missing.push(requirement);
    else matched.push({ ...requirement, matchedName });
  }

  const total = requirements.length;
  return {
    total,
    matched,
    missing,
    percent: total === 0 ? null : Math.round((matched.length / total) * 100),
  };
}
