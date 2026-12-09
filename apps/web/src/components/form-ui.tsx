"use client";

import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form-state";

export const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus-visible:border-cobalt disabled:bg-paper disabled:text-muted aria-[invalid=true]:border-danger";

/** Erro do campo; aceita chaves aninhadas da API (ex.: "highlights.0"). */
export function errorFor(state: FormState, name: string) {
  const errors = state.fieldErrors;
  if (!errors) return undefined;
  return errors[name] ?? Object.entries(errors).find(([key]) => key.startsWith(`${name}.`))?.[1];
}

/** Valor a exibir: o que o usuário enviou (se houve erro) ou o valor salvo. */
export const valueOf = (state: FormState, name: string, fallback = "") =>
  state.values?.[name] ?? fallback;

type FieldProps = {
  label: string;
  name: string;
  state: FormState;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
  type?: "text" | "url" | "tel" | "month";
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  multiline?: boolean;
  rows?: number;
};

export function Field({
  label,
  name,
  state,
  defaultValue = "",
  hint,
  required,
  type = "text",
  placeholder,
  maxLength,
  disabled,
  multiline,
  rows = 4,
}: FieldProps) {
  const error = errorFor(state, name);
  const common = {
    id: name,
    name,
    defaultValue: valueOf(state, name, defaultValue),
    required,
    placeholder,
    maxLength,
    disabled,
    className: inputClass,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${name}-error` : hint ? `${name}-hint` : undefined,
  };

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {multiline ? <textarea rows={rows} {...common} /> : <input type={type} {...common} />}
      {error ? (
        <p id={`${name}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-60"
    >
      {pending ? "Salvando..." : children}
    </button>
  );
}

export function FormMessage({ state, successText }: { state: FormState; successText?: string }) {
  if (state.status === "error" && state.message) {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.message}
      </p>
    );
  }
  if (state.status === "success" && successText) {
    return (
      <p role="status" className="text-sm text-pass">
        {successText}
      </p>
    );
  }
  return null;
}

export function Card({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const secondaryButton =
  "rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:border-ink";

type SelectFieldProps = {
  label: string;
  name: string;
  state: FormState;
  defaultValue?: string;
  options: { value: string; label: string }[];
};

export function SelectField({ label, name, state, defaultValue = "", options }: SelectFieldProps) {
  const error = errorFor(state, name);
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={valueOf(state, name, defaultValue)}
        className={inputClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
