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

/** Página ainda sem conteúdo (decisão do usuário: termos e privacidade ficam para depois). */
export function PendingNotice() {
  return <p className="rounded-lg border border-line bg-white p-5 text-muted">Este documento está em elaboração e será publicado em breve.</p>;
}
