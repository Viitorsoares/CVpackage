"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import type { AchievementType, ImportDraft, ImportResult } from "@/lib/api-client";
import { LANGUAGE_LEVELS } from "@/lib/language-levels";
import { Card, inputClass, secondaryButton } from "@/components/form-ui";
import { confirmImportAction, readResumeFileAction, type ImportConfirmBody, type ReadResumeState } from "../import-actions";
import { ACHIEVEMENT_TYPE_LABELS } from "./achievements-section";

// ---- Estado da revisão (tudo em texto, como nos formulários) ----

type ExperienceRow = {
  include: boolean;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  highlights: string;
  technologies: string;
};
type EducationRow = {
  include: boolean;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  current: boolean;
};
type Review = {
  profile: ImportDraft["profile"];
  experiences: ExperienceRow[];
  educations: EducationRow[];
  skills: { include: boolean; name: string }[];
  languages: { include: boolean; name: string; level: string }[];
  achievements: { include: boolean; type: AchievementType; title: string; description: string }[];
};

const toReview = (draft: ImportDraft): Review => ({
  profile: draft.profile,
  experiences: draft.experiences.map((item) => ({
    ...item,
    include: true,
    highlights: item.highlights.join("\n"),
    technologies: item.technologies.join(", "),
  })),
  educations: draft.educations.map((item) => ({ ...item, include: true })),
  skills: draft.skills.map((name) => ({ include: true, name })),
  languages: draft.languages.map((item) => ({ ...item, include: true })),
  achievements: draft.achievements.map((item) => ({ ...item, include: true })),
});

const lines = (value: string) => value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const csv = (value: string) => value.split(",").map((s) => s.trim()).filter(Boolean);

/**
 * Monta o corpo só com os itens marcados e guarda, para cada lista, a posição original de cada
 * item enviado: os erros da API ("experiences.0.startDate") voltam para o item certo na tela.
 */
function buildBody(review: Review) {
  const positions: Record<string, number[]> = {};
  function kept<T extends { include: boolean }>(name: string, rows: T[]) {
    const chosen = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.include);
    positions[name] = chosen.map(({ index }) => index);
    return chosen.map(({ row }) => row);
  }

  const body: ImportConfirmBody = {
    profile: review.profile,
    experiences: kept("experiences", review.experiences).map((item) => ({
      company: item.company,
      role: item.role,
      location: item.location,
      startDate: item.startDate,
      endDate: item.current ? "" : item.endDate,
      highlights: lines(item.highlights),
      technologies: csv(item.technologies),
    })),
    educations: kept("educations", review.educations).map((item) => ({
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      startDate: item.startDate,
      endDate: item.current ? "" : item.endDate,
    })),
    skills: kept("skills", review.skills).map((item) => ({ name: item.name })),
    languages: kept("languages", review.languages).map((item) => ({ name: item.name, level: item.level })),
    achievements: kept("achievements", review.achievements).map((item) => ({
      type: item.type,
      title: item.title,
      description: item.description,
    })),
  };

  const toScreen = (errors: Record<string, string>) => {
    const mapped: Record<string, string> = {};
    for (const [key, message] of Object.entries(errors)) {
      const [list, index, ...rest] = key.split(".");
      const original = list && index !== undefined ? positions[list]?.[Number(index)] : undefined;
      mapped[original !== undefined ? [list, original, ...rest].join(".") : key] = message;
    }
    return mapped;
  };

  return { body, toScreen };
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function resultMessage({ added, skipped }: ImportResult) {
  const parts = [
    added.experiences && plural(added.experiences, "experiência", "experiências"),
    added.educations && plural(added.educations, "formação", "formações"),
    added.achievements && plural(added.achievements, "curso ou certificado", "cursos e certificados"),
    added.languages && plural(added.languages, "idioma", "idiomas"),
    added.skills && plural(added.skills, "competência", "competências"),
    added.profileFields && plural(added.profileFields, "dado pessoal", "dados pessoais"),
  ].filter(Boolean);
  let message = parts.length ? `Adicionado ao seu perfil: ${parts.join(", ")}.` : "Nada novo para adicionar.";
  if (skipped.duplicates) message += ` ${plural(skipped.duplicates, "item ignorado porque já existia", "itens ignorados porque já existiam")}.`;
  if (skipped.achievementsOverLimit) {
    message += ` ${plural(skipped.achievementsOverLimit, "curso/certificado ficou", "cursos/certificados ficaram")} de fora pelo limite de 30.`;
  }
  return message;
}

// ---- Campos da revisão ----

type InputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: "text" | "month" | "url" | "tel";
  multiline?: boolean;
  rows?: number;
  hint?: string;
  disabled?: boolean;
  maxLength?: number;
};

function ReviewInput({ id, label, value, onChange, error, type = "text", multiline, rows = 3, hint, disabled, maxLength }: InputProps) {
  const common = {
    id,
    value,
    disabled,
    maxLength,
    className: inputClass,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {multiline ? (
        <textarea rows={rows} {...common} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input type={type} {...common} onChange={(event) => onChange(event.target.value)} />
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function IncludeToggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 accent-cobalt" />
      {label}
    </label>
  );
}

function ReviewGroup({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 font-display text-lg font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

const itemBox = (include: boolean) =>
  `space-y-3 rounded-lg border border-line p-4 ${include ? "bg-paper" : "bg-white opacity-60"}`;

// ---- Tela de revisão ----

function ReviewForm({ draft, onClose, onDone }: { draft: ImportDraft; onClose: () => void; onDone: (message: string) => void }) {
  const [review, setReview] = useState(() => toReview(draft));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const setProfile = (field: keyof Review["profile"], value: string) =>
    setReview((current) => ({ ...current, profile: { ...current.profile, [field]: value } }));

  function setRow<K extends "experiences" | "educations" | "skills" | "languages" | "achievements">(
    list: K,
    index: number,
    patch: Partial<Review[K][number]>,
  ) {
    setReview((current) => ({
      ...current,
      [list]: current[list].map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  }

  const nothingFound =
    !review.experiences.length &&
    !review.educations.length &&
    !review.skills.length &&
    !review.languages.length &&
    !review.achievements.length &&
    !Object.values(review.profile).some(Boolean);

  function submit() {
    const { body, toScreen } = buildBody(review);
    startTransition(async () => {
      const state = await confirmImportAction(body);
      if (state.status === "success" && state.result) {
        onDone(resultMessage(state.result));
        return;
      }
      setErrors(state.fieldErrors ? toScreen(state.fieldErrors) : {});
      setMessage(state.message ?? "Não foi possível salvar. Tente novamente.");
    });
  }

  if (nothingFound) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted">Não encontramos informações profissionais neste arquivo. Confira se é o currículo certo ou preencha o perfil manualmente.</p>
        <button type="button" onClick={onClose} className={secondaryButton}>Voltar</button>
      </div>
    );
  }

  const err = (key: string) => errors[key];

  return (
    <div className="space-y-8">
      <p className="rounded-lg border border-cobalt/30 bg-cobalt/5 p-3 text-sm">
        Confira o que encontramos e corrija o que precisar. Desmarque o que não quiser importar.
        Nada do que já está no seu perfil será apagado ou trocado: itens repetidos são ignorados.
      </p>

      <ReviewGroup title="Dados gerais" count={1}>
        <p className="text-xs text-muted">Só preenchemos os campos que estão vazios no seu perfil.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <ReviewInput id="imp-headline" label="Título profissional" value={review.profile.headline} onChange={(v) => setProfile("headline", v)} error={err("profile.headline")} maxLength={120} />
          <ReviewInput id="imp-phone" label="Telefone" type="tel" value={review.profile.phone} onChange={(v) => setProfile("phone", v)} error={err("profile.phone")} maxLength={30} />
          <ReviewInput id="imp-linkedin" label="LinkedIn" type="url" value={review.profile.linkedinUrl} onChange={(v) => setProfile("linkedinUrl", v)} error={err("profile.linkedinUrl")} />
          <ReviewInput id="imp-github" label="GitHub" type="url" value={review.profile.githubUrl} onChange={(v) => setProfile("githubUrl", v)} error={err("profile.githubUrl")} />
          <ReviewInput id="imp-website" label="Site ou portfólio" type="url" value={review.profile.websiteUrl} onChange={(v) => setProfile("websiteUrl", v)} error={err("profile.websiteUrl")} />
        </div>
        <ReviewInput id="imp-summary" label="Resumo profissional" multiline rows={4} value={review.profile.summary} onChange={(v) => setProfile("summary", v)} error={err("profile.summary")} maxLength={2000} />
      </ReviewGroup>

      <ReviewGroup title="Experiências" count={review.experiences.length}>
        {review.experiences.map((item, i) => (
          <div key={i} className={itemBox(item.include)}>
            <IncludeToggle checked={item.include} onChange={(include) => setRow("experiences", i, { include })} label={`Importar ${item.role || "experiência"}${item.company ? ` · ${item.company}` : ""}`} />
            {item.include && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ReviewInput id={`imp-exp-${i}-company`} label="Empresa *" value={item.company} onChange={(company) => setRow("experiences", i, { company })} error={err(`experiences.${i}.company`)} maxLength={120} />
                  <ReviewInput id={`imp-exp-${i}-role`} label="Cargo *" value={item.role} onChange={(role) => setRow("experiences", i, { role })} error={err(`experiences.${i}.role`)} maxLength={120} />
                  <ReviewInput id={`imp-exp-${i}-location`} label="Local" value={item.location} onChange={(location) => setRow("experiences", i, { location })} error={err(`experiences.${i}.location`)} maxLength={120} />
                </div>
                <div className="grid items-end gap-4 sm:grid-cols-3">
                  <ReviewInput id={`imp-exp-${i}-start`} label="Início *" type="month" value={item.startDate} onChange={(startDate) => setRow("experiences", i, { startDate })} error={err(`experiences.${i}.startDate`)} />
                  <ReviewInput id={`imp-exp-${i}-end`} label="Término" type="month" value={item.current ? "" : item.endDate} disabled={item.current} onChange={(endDate) => setRow("experiences", i, { endDate })} error={err(`experiences.${i}.endDate`)} />
                  <div className="pb-2.5">
                    <IncludeToggle checked={item.current} onChange={(current) => setRow("experiences", i, { current })} label="Trabalho atual" />
                  </div>
                </div>
                <ReviewInput id={`imp-exp-${i}-highlights`} label="Atividades e resultados" multiline rows={4} hint="Um por linha." value={item.highlights} onChange={(highlights) => setRow("experiences", i, { highlights })} error={err(`experiences.${i}.highlights`)} />
                <ReviewInput id={`imp-exp-${i}-tech`} label="Tecnologias" hint="Separadas por vírgula." value={item.technologies} onChange={(technologies) => setRow("experiences", i, { technologies })} error={err(`experiences.${i}.technologies`)} />
              </>
            )}
          </div>
        ))}
      </ReviewGroup>

      <ReviewGroup title="Formação" count={review.educations.length}>
        {review.educations.map((item, i) => (
          <div key={i} className={itemBox(item.include)}>
            <IncludeToggle checked={item.include} onChange={(include) => setRow("educations", i, { include })} label={`Importar ${item.fieldOfStudy || item.degree || "formação"}`} />
            {item.include && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ReviewInput id={`imp-edu-${i}-institution`} label="Instituição *" value={item.institution} onChange={(institution) => setRow("educations", i, { institution })} error={err(`educations.${i}.institution`)} maxLength={160} />
                  <ReviewInput id={`imp-edu-${i}-degree`} label="Tipo *" value={item.degree} onChange={(degree) => setRow("educations", i, { degree })} error={err(`educations.${i}.degree`)} maxLength={120} hint="Ex.: Bacharelado, Tecnólogo." />
                  <ReviewInput id={`imp-edu-${i}-field`} label="Curso *" value={item.fieldOfStudy} onChange={(fieldOfStudy) => setRow("educations", i, { fieldOfStudy })} error={err(`educations.${i}.fieldOfStudy`)} maxLength={120} />
                </div>
                <div className="grid items-end gap-4 sm:grid-cols-3">
                  <ReviewInput id={`imp-edu-${i}-start`} label="Início *" type="month" value={item.startDate} onChange={(startDate) => setRow("educations", i, { startDate })} error={err(`educations.${i}.startDate`)} />
                  <ReviewInput id={`imp-edu-${i}-end`} label="Conclusão" type="month" value={item.current ? "" : item.endDate} disabled={item.current} onChange={(endDate) => setRow("educations", i, { endDate })} error={err(`educations.${i}.endDate`)} />
                  <div className="pb-2.5">
                    <IncludeToggle checked={item.current} onChange={(current) => setRow("educations", i, { current })} label="Cursando" />
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </ReviewGroup>

      <ReviewGroup title="Cursos e certificados" count={review.achievements.length}>
        {review.achievements.map((item, i) => (
          <div key={i} className={itemBox(item.include)}>
            <IncludeToggle checked={item.include} onChange={(include) => setRow("achievements", i, { include })} label={`Importar ${item.title}`} />
            {item.include && (
              <>
                <div className="grid items-start gap-4 sm:grid-cols-[12rem_1fr]">
                  <div>
                    <label htmlFor={`imp-ach-${i}-type`} className="mb-1.5 block text-sm font-medium">Tipo</label>
                    <select id={`imp-ach-${i}-type`} value={item.type} onChange={(event) => setRow("achievements", i, { type: event.target.value as AchievementType })} className={inputClass}>
                      <option value="COURSE">{ACHIEVEMENT_TYPE_LABELS.COURSE}</option>
                      <option value="CERTIFICATE">{ACHIEVEMENT_TYPE_LABELS.CERTIFICATE}</option>
                    </select>
                  </div>
                  <ReviewInput id={`imp-ach-${i}-title`} label="Título *" value={item.title} onChange={(title) => setRow("achievements", i, { title })} error={err(`achievements.${i}.title`)} maxLength={160} />
                </div>
                <ReviewInput id={`imp-ach-${i}-description`} label="Descrição" multiline rows={2} value={item.description} onChange={(description) => setRow("achievements", i, { description })} error={err(`achievements.${i}.description`)} maxLength={1000} />
              </>
            )}
          </div>
        ))}
      </ReviewGroup>

      <ReviewGroup title="Idiomas" count={review.languages.length}>
        {review.languages.map((item, i) => (
          <div key={i} className={`${itemBox(item.include)} sm:flex sm:items-start sm:gap-4 sm:space-y-0`}>
            <div className="pt-2 sm:w-28"><IncludeToggle checked={item.include} onChange={(include) => setRow("languages", i, { include })} label="Importar" /></div>
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <ReviewInput id={`imp-lang-${i}-name`} label="Idioma" value={item.name} disabled={!item.include} onChange={(name) => setRow("languages", i, { name })} error={err(`languages.${i}.name`)} maxLength={40} />
              <div>
                <label htmlFor={`imp-lang-${i}-level`} className="mb-1.5 block text-sm font-medium">Nível</label>
                <select
                  id={`imp-lang-${i}-level`}
                  value={item.level}
                  disabled={!item.include}
                  onChange={(event) => setRow("languages", i, { level: event.target.value })}
                  className={inputClass}
                  aria-invalid={err(`languages.${i}.level`) ? true : undefined}
                >
                  <option value="" disabled>Selecione o nível</option>
                  {LANGUAGE_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.value === "NATIVE" ? level.label : `${level.value} · ${level.label}`}
                    </option>
                  ))}
                </select>
                {err(`languages.${i}.level`) && <p className="mt-1 text-xs text-danger">{err(`languages.${i}.level`)}</p>}
              </div>
            </div>
          </div>
        ))}
      </ReviewGroup>

      <ReviewGroup title="Competências" count={review.skills.length}>
        <p className="text-xs text-muted">Desmarque as que não quiser importar.</p>
        <div className="flex flex-wrap gap-2">
          {review.skills.map((item, i) => (
            <label
              key={i}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${
                item.include ? "border-cobalt bg-cobalt/10" : "border-line text-muted line-through"
              } ${err(`skills.${i}.name`) ? "border-danger" : ""}`}
              title={err(`skills.${i}.name`)}
            >
              <input type="checkbox" checked={item.include} onChange={(event) => setRow("skills", i, { include: event.target.checked })} className="sr-only" />
              {item.name}
            </label>
          ))}
        </div>
      </ReviewGroup>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
        >
          {pending ? "Salvando..." : "Adicionar ao meu currículo"}
        </button>
        <button type="button" onClick={onClose} disabled={pending} className={secondaryButton}>Cancelar</button>
        {message && <p role="alert" className="text-sm text-danger">{message}</p>}
      </div>
    </div>
  );
}

// ---- Envio do arquivo ----

function ReadButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
    >
      {pending ? "Lendo o currículo..." : "Ler currículo"}
    </button>
  );
}

const idle: ReadResumeState = { status: "idle" };

export function ImportSection() {
  const [state, action] = useActionState(readResumeFileAction, idle);
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (state.status === "success") {
      setDraft(state.draft);
      setDone(null);
    }
  }, [state]);

  return (
    <Card
      title="Importar currículo pronto"
      description="Já tem um currículo em PDF ou DOCX? Envie e nós preenchemos o perfil por você. Você revisa tudo antes de salvar."
    >
      {draft ? (
        <ReviewForm
          draft={draft}
          onClose={() => setDraft(null)}
          onDone={(message) => {
            setDraft(null);
            setDone(message);
          }}
        />
      ) : (
        <form action={action} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="import-file" className="sr-only">Arquivo do currículo</label>
            <input
              id="import-file"
              name="file"
              type="file"
              required
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-paper"
            />
            <ReadButton />
          </div>
          <p className="text-xs text-muted">
            PDF ou DOCX, até 5 MB. A leitura pode levar até um minuto. O arquivo não fica guardado: usamos só o texto
            para montar a revisão.
          </p>
          {state.status === "error" && <p role="alert" className="text-sm text-danger">{state.message}</p>}
          {done && <p role="status" className="text-sm text-pass">{done}</p>}
        </form>
      )}
    </Card>
  );
}
