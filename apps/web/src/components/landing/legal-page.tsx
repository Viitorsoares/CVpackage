import { SUPPORT_EMAIL } from "./content";

/** Responsável pelo CVpackage (controlador dos dados, LGPD). Pessoa física; com CNPJ, trocar aqui. */
export const LEGAL_OWNER = "Vitor Gabriel Rocha Soares";

/** Moldura das páginas de texto (legais e contato). */
export function LegalPage({ title, updatedAt, children }: { title: string; updatedAt?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{title}</h1>
      {updatedAt && <p className="mt-2 text-sm text-muted">Última atualização: {updatedAt}</p>}
      <div className="mt-8 space-y-5 leading-relaxed [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}

/** Link de e-mail do suporte, no estilo dos textos legais. */
export function SupportEmail() {
  return (
    <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all font-medium text-cobalt hover:underline">
      {SUPPORT_EMAIL}
    </a>
  );
}
