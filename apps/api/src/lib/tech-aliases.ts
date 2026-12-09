/** Chave compacta: sem acentos, minúscula, só letras, números, "+" e "#". "Node.js" -> "nodejs". */
export function normalizeKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "");
}

/**
 * Texto com palavras separadas por espaço, para busca por palavra inteira.
 * Junta grafias compostas: "front-end", "front end" e "frontend" viram a mesma palavra.
 */
export function normalizeWords(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim()
    .replace(/\bfront end\b/g, "frontend")
    .replace(/\bback end\b/g, "backend")
    .replace(/\bfull stack\b/g, "fullstack")
    .replace(/\bdev ops\b/g, "devops");
}

// chave compacta -> nome padrão. Cresce conforme encontrarmos variações reais.
const ALIASES: Record<string, string> = {
  js: "JavaScript", javascript: "JavaScript",
  ts: "TypeScript", typescript: "TypeScript",
  node: "Node.js", nodejs: "Node.js",
  react: "React", reactjs: "React",
  next: "Next.js", nextjs: "Next.js",
  vue: "Vue.js", vuejs: "Vue.js",
  angular: "Angular",
  express: "Express", expressjs: "Express",
  nestjs: "NestJS", nest: "NestJS",
  postgres: "PostgreSQL", postgresql: "PostgreSQL", psql: "PostgreSQL",
  mysql: "MySQL", sqlserver: "SQL Server", mssql: "SQL Server",
  mongo: "MongoDB", mongodb: "MongoDB",
  redis: "Redis", sql: "SQL", nosql: "NoSQL",
  k8s: "Kubernetes", kubernetes: "Kubernetes",
  docker: "Docker",
  aws: "AWS", amazonwebservices: "AWS",
  gcp: "Google Cloud", googlecloud: "Google Cloud", googlecloudplatform: "Google Cloud",
  azure: "Azure", microsoftazure: "Azure",
  git: "Git", github: "GitHub", gitlab: "GitLab",
  cicd: "CI/CD", ci: "CI/CD", cd: "CI/CD",
  rest: "REST APIs", restful: "REST APIs", restapi: "REST APIs", restapis: "REST APIs",
  apirest: "REST APIs", apirestful: "REST APIs", apisrest: "REST APIs",
  graphql: "GraphQL",
  go: "Go", golang: "Go",
  csharp: "C#", "c#": "C#",
  dotnet: ".NET", net: ".NET",
  python: "Python", java: "Java", php: "PHP", ruby: "Ruby", rust: "Rust",
  spring: "Spring Boot", springboot: "Spring Boot",
  prisma: "Prisma",
  tailwind: "Tailwind CSS", tailwindcss: "Tailwind CSS",
  html: "HTML", html5: "HTML", css: "CSS", css3: "CSS",
  linux: "Linux", terraform: "Terraform",
  frontend: "Front-end", backend: "Back-end", fullstack: "Full Stack", devops: "DevOps",
};

/** Nome padronizado quando conhecido; senão, o próprio nome (aparado). */
export function canonicalName(name: string) {
  const trimmed = name.trim().replace(/\s+/g, " ");
  return ALIASES[normalizeKey(trimmed)] ?? trimmed;
}

// ---------- Comparação por conceito (usada pelo indicador de compatibilidade) ----------

// Palavras que só qualificam ("boa comunicação", "habilidade de comunicação") e não mudam o assunto.
const QUALIFIERS = new Set([
  "boa", "bom", "boas", "bons", "otima", "otimo", "excelente", "forte", "fortes", "solida", "solido",
  "habilidade", "habilidades", "capacidade", "competencia", "competencias", "conhecimento", "conhecimentos",
  "experiencia", "experience",
  "de", "da", "do", "das", "dos", "em", "e", "com", "para", "a", "o", "as", "os", "ou", "no", "na", "nos", "nas",
  "skills", "skill", "good", "strong", "excellent", "great", "ability", "abilities", "and", "of", "in", "with", "to", "the",
]);

// Grupos de palavras do mesmo sentido (formas sem acento e já sem o "s" do plural). A 1ª é a principal.
// Lista curta e controlada, de propósito: sem "radicais" automáticos, que juntariam "comunicação" e "comunidade".
const CONCEPT_GROUPS: string[][] = [
  ["aprendizado", "aprender", "aprendizagem", "aprendendo", "aprendo", "learning", "learn"],
  ["continuo", "continuamente", "continua", "continuar", "continuous", "continuously"],
  ["proatividade", "proativo", "proativa", "proactive", "proactivity"],
  ["comprometimento", "comprometido", "comprometida", "compromisso", "commitment", "committed"],
  ["revisao", "revisoe", "revisar", "revisando", "review"],
  ["equipe", "time", "squad", "team"],
  ["colaboracao", "colaboracoe", "colaborar", "colaborativo", "collaboration", "collaborate"],
  ["trabalho", "trabalhar", "trabalhando", "teamwork"],
  ["lideranca", "liderar", "lider", "leadership"],
  ["comunicacao", "comunicacoe", "comunicar", "comunicativo", "communication"],
  ["teste", "testar", "testado", "testing", "test"],
  ["automacao", "automacoe", "automatizado", "automatizar", "automated", "automation"],
  ["prazo", "deadline"],
  ["qualidade", "quality"],
  ["codigo", "code"],
  ["documentacao", "documentacoe", "documentar", "documentation"],
  ["analise", "analisar", "analitico", "analytical", "analysis"],
  ["desenvolvimento", "desenvolver", "desenvolve", "desenvolvedor", "desenvolvedora", "desenvolvedore", "development", "develop", "developer"],
  ["proprio", "autoral", "autorais", "autoria"],
  ["publicado", "publicar", "publicacao", "deploy", "deployado"],
];

const CONCEPT = new Map<string, string>();
for (const [main, ...others] of CONCEPT_GROUPS) {
  if (!main) continue;
  CONCEPT.set(main, main);
  for (const word of others) CONCEPT.set(word, main);
}

/** Remove só o "s" do plural simples ("prazos" -> "prazo"); não mexe em "css", "redis", "status". */
const singular = (word: string) =>
  word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && !/[iu]s$/.test(word) ? word.slice(0, -1) : word;

/** Palavras principais de um texto: sem qualificadores, no singular e agrupadas por sentido. */
export function conceptTokens(value: string) {
  return normalizeWords(value)
    .split(" ")
    .filter((word) => word && !QUALIFIERS.has(word))
    .map((word) => {
      const base = singular(word);
      return CONCEPT.get(base) ?? base;
    });
}
