import type { ResumeContent } from "@/lib/api-client";
import { resumeLevelText } from "@/lib/language-levels";

const labels = {
  pt: { summary: "Resumo", experience: "Experiência profissional", education: "Formação acadêmica", skills: "Competências", languages: "Idiomas", technologies: "Tecnologias", achievements: "Cursos e certificações", course: "Curso", certificate: "Certificado", present: "atual", locale: "pt-BR" },
  en: { summary: "Summary", experience: "Professional experience", education: "Education", skills: "Skills", languages: "Languages", technologies: "Technologies", achievements: "Courses and certifications", course: "Course", certificate: "Certificate", present: "Present", locale: "en-US" },
} as const;

function month(value: string, locale: string) {
  if (!/^\d{4}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${value}-01T00:00:00.000Z`),
  );
}

const bareUrl = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="border-b border-ink/30 pb-1 text-xs font-bold uppercase tracking-widest">{title}</h2>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

/** Marca d'água diagonal repetida. Só visual: o bloqueio real fica na exportação (API). */
function Watermark() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <div className="absolute -inset-1/2 flex -rotate-30 flex-col justify-around">
        {Array.from({ length: 10 }, (_, row) => (
          <p
            key={row}
            className="whitespace-nowrap text-center font-display text-6xl font-bold tracking-[0.3em] text-ink/12"
          >
            {"PRÉVIA  ".repeat(8)}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Currículo em coluna única e texto simples (sem tabelas ou ícones), amigável a ATS. */
export function ResumePreview({
  content,
  language,
  watermark = false,
}: {
  content: ResumeContent;
  language: string;
  watermark?: boolean;
}) {
  const t = language === "en" ? labels.en : labels.pt;
  const { contact } = content;
  const contactLine = [
    contact.email,
    contact.phone,
    contact.location,
    contact.linkedinUrl && bareUrl(contact.linkedinUrl),
    contact.githubUrl && bareUrl(contact.githubUrl),
    contact.websiteUrl && bareUrl(contact.websiteUrl),
  ].filter(Boolean);

  return (
    <article
      aria-label="Prévia do currículo"
      className="relative rounded-lg border border-line bg-white p-8 text-[0.9rem] leading-relaxed text-black shadow-sm sm:p-10"
    >
      {watermark && <Watermark />}
      <header>
        <h1 className="text-2xl font-bold">{contact.name || contact.email}</h1>
        {content.headline && <p className="mt-0.5 text-base">{content.headline}</p>}
        {contactLine.length > 0 && <p className="mt-1 break-words text-sm">{contactLine.join(" · ")}</p>}
      </header>

      {content.summary && (
        <Section title={t.summary}>
          <p className="whitespace-pre-line">{content.summary}</p>
        </Section>
      )}

      {content.experiences.length > 0 && (
        <Section title={t.experience}>
          {content.experiences.map((item, index) => (
            <div key={index}>
              <div className="flex flex-wrap justify-between gap-x-4">
                <h3 className="font-semibold">
                  {item.role} · {item.company}
                </h3>
                <span className="text-sm">
                  {month(item.startDate, t.locale)} – {item.endDate ? month(item.endDate, t.locale) : t.present}
                </span>
              </div>
              {item.location && <p className="text-sm">{item.location}</p>}
              {item.bullets.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {item.bullets.map((bullet, i) => <li key={i}>{bullet}</li>)}
                </ul>
              )}
              {item.technologies.length > 0 && (
                <p className="mt-1 text-sm">
                  <span className="font-semibold">{t.technologies}:</span> {item.technologies.join(", ")}
                </p>
              )}
            </div>
          ))}
        </Section>
      )}

      {content.educations.length > 0 && (
        <Section title={t.education}>
          {content.educations.map((item, index) => (
            <div key={index} className="flex flex-wrap justify-between gap-x-4">
              <div>
                <h3 className="font-semibold">
                  {item.degree} – {item.fieldOfStudy}
                </h3>
                <p className="text-sm">{item.institution}</p>
              </div>
              <span className="text-sm">
                {month(item.startDate, t.locale)} – {item.endDate ? month(item.endDate, t.locale) : t.present}
              </span>
            </div>
          ))}
        </Section>
      )}

      {content.achievements.length > 0 && (
        <Section title={t.achievements}>
          {content.achievements.map((item, index) => (
            <div key={index}>
              <h3 className="font-semibold">
                {item.title} · {item.type === "CERTIFICATE" ? t.certificate : t.course}
              </h3>
              {item.description && <p className="whitespace-pre-line">{item.description}</p>}
            </div>
          ))}
        </Section>
      )}

      {content.skills.length > 0 && (
        <Section title={t.skills}>
          <p>{content.skills.join(", ")}</p>
        </Section>
      )}

      {content.languages.length > 0 && (
        <Section title={t.languages}>
          <p>{content.languages.map((item) => `${item.name} (${resumeLevelText(item.level, language)})`).join(", ")}</p>
        </Section>
      )}
    </article>
  );
}
