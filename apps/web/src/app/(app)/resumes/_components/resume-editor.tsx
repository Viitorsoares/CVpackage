"use client";

import { useId } from "react";
import type { AchievementType, ResumeContent } from "@/lib/api-client";
import { inputClass, secondaryButton } from "@/components/form-ui";
import { LANGUAGE_LEVELS, levelText } from "@/lib/language-levels";

// ---------- Modelo editável (strings simples nos campos) ----------

type EditExperience = {
  company: string; role: string; location: string; startDate: string; endDate: string;
  current: boolean; bulletsText: string; techText: string;
};
type EditEducation = {
  institution: string; degree: string; fieldOfStudy: string; startDate: string; endDate: string; current: boolean;
};
export type Editable = {
  contact: { name: string; email: string; phone: string; location: string; linkedinUrl: string; githubUrl: string; websiteUrl: string };
  headline: string;
  summary: string;
  experiences: EditExperience[];
  educations: EditEducation[];
  skillsText: string;
  languages: ResumeContent["languages"];
  achievements: EditAchievement[];
};
type EditAchievement = { type: AchievementType; title: string; description: string };

const lines = (value: string) => value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const list = (value: string) => value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);

export function toEditable(content: ResumeContent): Editable {
  const { contact } = content;
  return {
    contact: {
      name: contact.name, email: contact.email, phone: contact.phone ?? "", location: contact.location ?? "",
      linkedinUrl: contact.linkedinUrl ?? "", githubUrl: contact.githubUrl ?? "", websiteUrl: contact.websiteUrl ?? "",
    },
    headline: content.headline ?? "",
    summary: content.summary ?? "",
    experiences: content.experiences.map((item) => ({
      company: item.company, role: item.role, location: item.location ?? "", startDate: item.startDate,
      endDate: item.endDate ?? "", current: item.endDate === null,
      bulletsText: item.bullets.join("\n"), techText: item.technologies.join(", "),
    })),
    educations: content.educations.map((item) => ({
      institution: item.institution, degree: item.degree, fieldOfStudy: item.fieldOfStudy,
      startDate: item.startDate, endDate: item.endDate ?? "", current: item.endDate === null,
    })),
    skillsText: content.skills.join(", "),
    languages: content.languages,
    achievements: (content.achievements ?? []).map((item) => ({
      type: item.type, title: item.title, description: item.description ?? "",
    })),
  };
}

/** Campos vazios seguem como "" (a API converte para nulo ao validar). */
export function toContent(editable: Editable): ResumeContent {
  const { contact } = editable;
  return {
    contact: {
      name: contact.name, email: contact.email, phone: contact.phone, location: contact.location,
      linkedinUrl: contact.linkedinUrl, githubUrl: contact.githubUrl, websiteUrl: contact.websiteUrl,
    },
    headline: editable.headline,
    summary: editable.summary,
    experiences: editable.experiences.map((item) => ({
      company: item.company, role: item.role, location: item.location, startDate: item.startDate,
      endDate: item.current ? null : item.endDate,
      bullets: lines(item.bulletsText), technologies: list(item.techText),
    })),
    educations: editable.educations.map((item) => ({
      institution: item.institution, degree: item.degree, fieldOfStudy: item.fieldOfStudy,
      startDate: item.startDate, endDate: item.current ? null : item.endDate,
    })),
    skills: list(editable.skillsText),
    languages: editable.languages,
    // Descrição vazia segue como "" (a API converte para nulo); null mantém o tipo da prévia.
    achievements: editable.achievements.map((item) => ({
      type: item.type, title: item.title, description: item.description.trim() ? item.description : null,
    })),
  };
}

// ---------- Componentes ----------

type InputProps = {
  label: string; value: string; onChange: (value: string) => void; error?: string;
  type?: "text" | "url" | "tel" | "month" | "email"; multiline?: boolean; rows?: number;
  hint?: string; disabled?: boolean; placeholder?: string;
};

function Input({ label, value, onChange, error, type = "text", multiline, rows = 4, hint, disabled, placeholder }: InputProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const common = {
    id, value, disabled, placeholder, className: inputClass,
    "aria-invalid": error ? true : undefined, "aria-describedby": describedBy,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {multiline ? (
        <textarea rows={rows} {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type={type} {...common} onChange={(e) => onChange(e.target.value)} />
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function Group({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <fieldset className="rounded-lg border border-line bg-paper p-4">
      <legend className="px-1 font-display text-base font-semibold">{title}</legend>
      <div className="space-y-4">{children}</div>
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </fieldset>
  );
}

function patchAt<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item));
}
function move<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  if (item !== undefined) copy.splice(to, 0, item);
  return copy;
}

type EditorProps = { value: Editable; onChange: (value: Editable) => void; errors: Record<string, string> };

export function ResumeEditor({ value, onChange, errors }: EditorProps) {
  // Erro do campo exato ou de itens aninhados (ex.: "experiences.0.bullets.2").
  const fe = (path: string) =>
    errors[path] ?? Object.entries(errors).find(([key]) => key.startsWith(`${path}.`))?.[1];
  const set = (patch: Partial<Editable>) => onChange({ ...value, ...patch });
  const setContact = (patch: Partial<Editable["contact"]>) => set({ contact: { ...value.contact, ...patch } });

  return (
    <div className="space-y-5">
      <Group title="Contato">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome" value={value.contact.name} onChange={(v) => setContact({ name: v })} error={fe("contact.name")} />
          <Input label="E-mail" type="email" value={value.contact.email} onChange={(v) => setContact({ email: v })} error={fe("contact.email")} />
          <Input label="Telefone" type="tel" value={value.contact.phone} onChange={(v) => setContact({ phone: v })} error={fe("contact.phone")} />
          <Input label="Localização" value={value.contact.location} onChange={(v) => setContact({ location: v })} error={fe("contact.location")} />
          <Input label="LinkedIn" type="url" value={value.contact.linkedinUrl} onChange={(v) => setContact({ linkedinUrl: v })} error={fe("contact.linkedinUrl")} />
          <Input label="GitHub" type="url" value={value.contact.githubUrl} onChange={(v) => setContact({ githubUrl: v })} error={fe("contact.githubUrl")} />
        </div>
        <Input label="Site ou portfólio" type="url" value={value.contact.websiteUrl} onChange={(v) => setContact({ websiteUrl: v })} error={fe("contact.websiteUrl")} />
      </Group>

      <Group title="Título e resumo">
        <Input label="Título profissional" value={value.headline} onChange={(v) => set({ headline: v })} error={fe("headline")} />
        <Input label="Resumo" multiline rows={5} value={value.summary} onChange={(v) => set({ summary: v })} error={fe("summary")} />
      </Group>

      {value.experiences.map((item, index) => {
        const base = `experiences.${index}`;
        const update = (patch: Partial<EditExperience>) => set({ experiences: patchAt(value.experiences, index, patch) });
        return (
          <Group
            key={index}
            title={`Experiência ${index + 1}`}
            actions={
              <>
                <button type="button" className={secondaryButton} disabled={index === 0} onClick={() => set({ experiences: move(value.experiences, index, index - 1) })}>Subir</button>
                <button type="button" className={secondaryButton} disabled={index === value.experiences.length - 1} onClick={() => set({ experiences: move(value.experiences, index, index + 1) })}>Descer</button>
                <button type="button" className="text-sm font-medium text-danger hover:underline" onClick={() => set({ experiences: value.experiences.filter((_, i) => i !== index) })}>Remover</button>
              </>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Cargo" value={item.role} onChange={(v) => update({ role: v })} error={fe(`${base}.role`)} />
              <Input label="Empresa" value={item.company} onChange={(v) => update({ company: v })} error={fe(`${base}.company`)} />
              <Input label="Início" type="month" placeholder="AAAA-MM" value={item.startDate} onChange={(v) => update({ startDate: v })} error={fe(`${base}.startDate`)} />
              <Input label="Término" type="month" placeholder="AAAA-MM" value={item.endDate} disabled={item.current} onChange={(v) => update({ endDate: v })} error={fe(`${base}.endDate`)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-cobalt" checked={item.current} onChange={(e) => update({ current: e.target.checked })} />
              Trabalho aqui atualmente
            </label>
            <Input label="Localização" value={item.location} onChange={(v) => update({ location: v })} error={fe(`${base}.location`)} />
            <Input label="Conquistas e responsabilidades" multiline rows={6} hint="Uma por linha." value={item.bulletsText} onChange={(v) => update({ bulletsText: v })} error={fe(`${base}.bullets`)} />
            <Input label="Tecnologias" hint="Separadas por vírgula." value={item.techText} onChange={(v) => update({ techText: v })} error={fe(`${base}.technologies`)} />
          </Group>
        );
      })}

      {value.educations.map((item, index) => {
        const base = `educations.${index}`;
        const update = (patch: Partial<EditEducation>) => set({ educations: patchAt(value.educations, index, patch) });
        return (
          <Group
            key={index}
            title={`Formação ${index + 1}`}
            actions={
              <button type="button" className="text-sm font-medium text-danger hover:underline" onClick={() => set({ educations: value.educations.filter((_, i) => i !== index) })}>Remover</button>
            }
          >
            <Input label="Instituição" value={item.institution} onChange={(v) => update({ institution: v })} error={fe(`${base}.institution`)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Grau" value={item.degree} onChange={(v) => update({ degree: v })} error={fe(`${base}.degree`)} />
              <Input label="Curso" value={item.fieldOfStudy} onChange={(v) => update({ fieldOfStudy: v })} error={fe(`${base}.fieldOfStudy`)} />
              <Input label="Início" type="month" placeholder="AAAA-MM" value={item.startDate} onChange={(v) => update({ startDate: v })} error={fe(`${base}.startDate`)} />
              <Input label="Término" type="month" placeholder="AAAA-MM" value={item.endDate} disabled={item.current} onChange={(v) => update({ endDate: v })} error={fe(`${base}.endDate`)} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-cobalt" checked={item.current} onChange={(e) => update({ current: e.target.checked })} />
              Em andamento
            </label>
          </Group>
        );
      })}

      {value.achievements.map((item, index) => {
        const base = `achievements.${index}`;
        const update = (patch: Partial<EditAchievement>) => set({ achievements: patchAt(value.achievements, index, patch) });
        return (
          <Group
            key={`achievement-${index}`}
            title={`Curso ou certificado ${index + 1}`}
            actions={
              <>
                <button type="button" className={secondaryButton} disabled={index === 0} onClick={() => set({ achievements: move(value.achievements, index, index - 1) })}>Subir</button>
                <button type="button" className={secondaryButton} disabled={index === value.achievements.length - 1} onClick={() => set({ achievements: move(value.achievements, index, index + 1) })}>Descer</button>
                <button type="button" className="text-sm font-medium text-danger hover:underline" onClick={() => set({ achievements: value.achievements.filter((_, i) => i !== index) })}>Remover</button>
              </>
            }
          >
            <div className="grid items-start gap-4 sm:grid-cols-[12rem_1fr]">
              <div>
                <label htmlFor={`${base}-type`} className="mb-1.5 block text-sm font-medium">Tipo</label>
                <select
                  id={`${base}-type`}
                  className={inputClass}
                  value={item.type}
                  onChange={(e) => update({ type: e.target.value as AchievementType })}
                >
                  <option value="COURSE">Curso</option>
                  <option value="CERTIFICATE">Certificado</option>
                </select>
              </div>
              <Input label="Título" value={item.title} onChange={(v) => update({ title: v })} error={fe(`${base}.title`)} />
            </div>
            <Input label="Descrição" multiline rows={3} hint="Opcional." value={item.description} onChange={(v) => update({ description: v })} error={fe(`${base}.description`)} />
          </Group>
        );
      })}

      <Group title="Competências">
        <Input label="Competências" hint="Separadas por vírgula." multiline rows={3} value={value.skillsText} onChange={(v) => set({ skillsText: v })} error={fe("skills")} />
      </Group>

      {value.languages.length > 0 && (
        <Group title="Idiomas">
          {value.languages.map((item, index) => (
            <div key={index} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Input label="Idioma" value={item.name} onChange={(v) => set({ languages: patchAt(value.languages, index, { name: v }) })} error={fe(`languages.${index}.name`)} />
              <div>
                <label className="mb-1.5 block text-sm font-medium">Nível</label>
                <select
                  className={inputClass}
                  value={item.level}
                  onChange={(e) => set({ languages: patchAt(value.languages, index, { level: e.target.value as typeof item.level }) })}
                >
                  {LANGUAGE_LEVELS.map((entry) => (
                    <option key={entry.value} value={entry.value}>{levelText(entry.value)}</option>
                  ))}
                </select>
              </div>
              <button type="button" className="pb-2 text-sm font-medium text-danger hover:underline" onClick={() => set({ languages: value.languages.filter((_, i) => i !== index) })}>Remover</button>
            </div>
          ))}
        </Group>
      )}
    </div>
  );
}
