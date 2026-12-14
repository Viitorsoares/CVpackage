import Link from "next/link";
import { HERO } from "./content";
import { primaryButton } from "./site-header";

// ---- Demonstração: currículo de exemplo + avaliação de compatibilidade (feita em HTML) ----

type DemoResumeData = {
  name: string;
  headline: string;
  contact: string;
  summary: string;
  experiences: { role: string; company: string; period: string; bullets: string[]; tech: string }[];
  education: { title: string; school: string; period: string };
  courses: { title: string; detail: string }[];
  languages: string;
  skills: string;
};

const RESUMES: DemoResumeData[] = [
  {
    name: "Ana Souza",
    headline: "Desenvolvedora Front-end | React, TypeScript e Next.js",
    contact: "ana.souza@email.com · (11) 91234-5678 · São Paulo, SP · linkedin.com/in/anasouza · github.com/anasouza",
    summary:
      "Desenvolvedora front-end com 3 anos de experiência criando interfaces acessíveis e responsivas em React e TypeScript. Trabalho em equipe com design e back-end para entregar produtos usados por milhares de clientes.",
    experiences: [
      {
        role: "Desenvolvedora Front-end",
        company: "Mercado Aurora",
        period: "mar 2022 – atual",
        bullets: [
          "Criei componentes reutilizáveis em React e TypeScript para o painel de vendas.",
          "Reduzi o tempo de carregamento das páginas em 40% migrando o site para Next.js.",
          "Integrei APIs REST e implementei formulários com validação e mensagens de erro claras.",
          "Implementei melhorias de acessibilidade seguindo as diretrizes WCAG em todo o checkout.",
        ],
        tech: "React · TypeScript · Next.js · Tailwind CSS",
      },
      {
        role: "Desenvolvedora Web Júnior",
        company: "Pixel Norte Agência Digital",
        period: "jan 2021 – fev 2022",
        bullets: [
          "Desenvolvi páginas responsivas em HTML, CSS e JavaScript para 15 clientes.",
          "Versionei o código com Git e participei de revisões de código com o time.",
          "Transformei layouts do Figma em páginas fiéis ao design e otimizadas para celular.",
        ],
        tech: "JavaScript · HTML · CSS · Git · Figma",
      },
      {
        role: "Estagiária de Desenvolvimento",
        company: "Vértice Labs",
        period: "mar 2020 – dez 2020",
        bullets: ["Ajudei a manter o site institucional e corrigi erros de layout em diferentes navegadores."],
        tech: "HTML · CSS · JavaScript",
      },
    ],
    education: { title: "Tecnólogo em Análise e Desenvolvimento de Sistemas", school: "Faculdade Horizonte", period: "2019 – 2021" },
    courses: [
      { title: "Next.js do zero ao deploy", detail: "Curso, 40 horas" },
      { title: "Scrum Foundation Professional Certificate (SFPC)", detail: "Certificado" },
      { title: "Acessibilidade na web", detail: "Curso, 20 horas" },
    ],
    languages: "Português (Nativo) · Inglês (Intermediário B1) · Espanhol (Básico A2)",
    skills: "React · TypeScript · Next.js · JavaScript · HTML · CSS · Tailwind CSS · Git · Figma · Acessibilidade · Trabalho em equipe · Comunicação",
  },
];

type DemoStatus = "MET" | "PARTIAL" | "NOT_MET";
const REQUIREMENTS: { name: string; required: boolean; status: DemoStatus; reason: string; evidence?: string }[] = [
  { name: "Testes automatizados (Jest)", required: false, status: "NOT_MET", reason: "Não aparece no currículo." },
  { name: "GraphQL", required: false, status: "NOT_MET", reason: "O currículo cita APIs REST, mas não GraphQL." },
  {
    name: "Inglês avançado",
    required: false,
    status: "PARTIAL",
    reason: "Tem inglês intermediário; a vaga pede avançado.",
    evidence: "Inglês (Intermediário B1)",
  },
  { name: "React", required: true, status: "MET", reason: "Desenvolve componentes em React.", evidence: "Criei componentes reutilizáveis em React e TypeScript" },
  { name: "TypeScript", required: true, status: "MET", reason: "Usa TypeScript no trabalho atual.", evidence: "componentes reutilizáveis em React e TypeScript" },
  { name: "Next.js", required: true, status: "MET", reason: "Migrou um site para Next.js.", evidence: "migrando o site para Next.js" },
  { name: "Consumo de APIs REST", required: true, status: "MET", reason: "Integrou APIs REST.", evidence: "Integrei APIs REST" },
  { name: "Trabalho em equipe", required: false, status: "MET", reason: "Atua com design e back-end.", evidence: "Trabalho em equipe com design e back-end" },
  {
    name: "Graduação em área de TI",
    required: true,
    status: "MET",
    reason: "Formada em Análise e Desenvolvimento de Sistemas.",
    evidence: "Tecnólogo em Análise e Desenvolvimento de Sistemas",
  },
  {
    name: "Acessibilidade web",
    required: false,
    status: "MET",
    reason: "Aplicou as diretrizes WCAG no checkout.",
    evidence: "melhorias de acessibilidade seguindo as diretrizes WCAG",
  },
  {
    name: "Metodologias ágeis",
    required: false,
    status: "MET",
    reason: "Tem certificação em Scrum.",
    evidence: "Scrum Foundation Professional Certificate (SFPC)",
  },
  { name: "Figma", required: false, status: "MET", reason: "Transforma layouts do Figma em páginas.", evidence: "Transformei layouts do Figma em páginas" },
];

const GROUPS = [
  { status: "NOT_MET", title: "Não atendidos", dot: "bg-danger" },
  { status: "PARTIAL", title: "Atendidos em parte", dot: "bg-cobalt" },
  { status: "MET", title: "Atendidos", dot: "bg-pass" },
] as const;

// Mesma regra do app: atendido vale 1 e em parte vale meio.
const count = (status: DemoStatus) => REQUIREMENTS.filter((item) => item.status === status).length;
const PERCENT = Math.round(((count("MET") + count("PARTIAL") * 0.5) / REQUIREMENTS.length) * 100);

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="mt-3 border-b border-line pb-1 text-[9px] font-bold uppercase tracking-wider text-ink">{children}</h4>
  );
}

function DemoResume({ resume, className = "" }: { resume: DemoResumeData; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-white p-4 shadow-xl shadow-ink/15 sm:p-5 ${className}`}>
      <p className="font-display text-base font-semibold">{resume.name}</p>
      <p className="mt-0.5 text-[10px] font-medium text-cobalt">{resume.headline}</p>
      <p className="mt-1 text-[9px] text-muted">{resume.contact}</p>

      <SectionLabel>Resumo</SectionLabel>
      <p className="mt-2 text-[10px] leading-snug">{resume.summary}</p>

      <SectionLabel>Experiência</SectionLabel>
      <div className="mt-2 space-y-3">
        {resume.experiences.map((item) => (
          <div key={item.company}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[10px]">
              <span className="font-semibold">
                {item.role} · {item.company}
              </span>
              <span className="text-[9px] text-muted">{item.period}</span>
            </div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[10px] leading-snug">
              {item.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <p className="mt-1 text-[9px] text-muted">Tecnologias: {item.tech}</p>
          </div>
        ))}
      </div>

      <SectionLabel>Formação</SectionLabel>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 text-[10px]">
        <span>
          <span className="font-semibold">{resume.education.title}</span> · {resume.education.school}
        </span>
        <span className="text-[9px] text-muted">{resume.education.period}</span>
      </div>

      <SectionLabel>Cursos e certificações</SectionLabel>
      <ul className="mt-2 space-y-1 text-[10px]">
        {resume.courses.map((course) => (
          <li key={course.title}>
            <span className="font-semibold">{course.title}</span> · {course.detail}
          </li>
        ))}
      </ul>

      <div className="grid gap-x-8 sm:grid-cols-2">
        <div>
          <SectionLabel>Idiomas</SectionLabel>
          <p className="mt-2 text-[10px]">{resume.languages}</p>
        </div>
        <div>
          <SectionLabel>Competências</SectionLabel>
          <p className="mt-2 text-[10px]">{resume.skills}</p>
        </div>
      </div>
    </div>
  );
}

function DemoCompat({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-white p-4 shadow-xl shadow-ink/15 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-xs font-semibold">Compatibilidade com a vaga</p>
          <span className="rounded-full bg-cobalt/10 px-2 py-0.5 text-[9px] font-medium text-cobalt">Avaliado por IA</span>
        </div>
        <p className="font-display text-xl font-semibold">{PERCENT}%</p>
      </div>
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-pass" style={{ width: `${PERCENT}%` }} />
      </div>
      <p className="mt-2 text-[10px] text-muted">
        Vaga: Desenvolvedora Front-end. De {REQUIREMENTS.length} requisitos: {count("MET")} atendidos, {count("PARTIAL")} em
        parte e {count("NOT_MET")} {count("NOT_MET") === 1 ? "não atendido" : "não atendidos"}.
      </p>

      <div className="mt-3 space-y-3">
        {GROUPS.map((group) => (
          <div key={group.status}>
            <h4 className="mb-2 text-[10px] font-semibold">{group.title}</h4>
            <ul className="space-y-1.5">
              {REQUIREMENTS.filter((item) => item.status === group.status).map((item) => (
                <li key={item.name} className="flex gap-3 text-[10px]">
                  <span aria-hidden className={`mt-1 size-1.5 shrink-0 rounded-full ${group.dot}`} />
                  <div>
                    <p className="font-medium">
                      {item.name}
                      {item.required && <span className="font-normal text-muted"> · obrigatório</span>}
                    </p>
                    <p className="text-muted">{item.reason}</p>
                    {item.evidence && (
                      <p className="mt-0.5 border-l-2 border-line pl-2 text-[9px] italic text-muted">“{item.evidence}”</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="overflow-hidden bg-linear-to-b from-white to-paper">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{HERO.title}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">{HERO.subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href={signedIn ? "/home" : "/sign-up"} className={`${primaryButton} px-6 py-3 text-base`}>
              {signedIn ? "Ir para o app" : HERO.cta}
            </Link>
            <a href="#como-funciona" className="text-sm font-semibold text-ink hover:text-cobalt">
              Ver como funciona →
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">{HERO.note}</p>
        </div>

        <figure
          aria-label="Exemplo de currículo gerado para uma vaga, com a avaliação de compatibilidade feita pela IA"
          className="mx-auto mt-12 grid max-w-4xl items-start gap-4 lg:grid-cols-[1.4fr_1fr]"
        >
          <DemoResume resume={RESUMES[0]!} />
          <DemoCompat />
        </figure>
      </div>
    </section>
  );
}
