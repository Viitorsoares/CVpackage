import type { ApiCompat, ApiRequirement } from "@/lib/api-client";

// A API envia "alternatives" quando a vaga aceita opções equivalentes (ex.: vários cursos de graduação)
// e, nos itens atendidos, "matchedName": o nome que o currículo comprova (ex.: o seu curso).
type Item = ApiRequirement & { alternatives?: string[]; matchedName?: string };

function Chips({ items, tone }: { items: Item[]; tone: "ok" | "missing" }) {
  const style =
    tone === "ok" ? "bg-pass/10 text-pass" : "border border-danger/30 bg-white text-danger";
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => {
        // Atendido: mostra só o que o currículo comprova. Não atendido: mostra o requisito e as opções aceitas.
        const label = tone === "ok" ? (item.matchedName ?? item.name) : item.name;
        const options = tone === "missing" ? (item.alternatives ?? []) : [];
        return (
          <li key={item.name} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
            {label}
            {item.importance === "REQUIRED" && <span className="opacity-70"> · obrigatório</span>}
            {options.length > 0 && <span className="opacity-70"> · uma entre: {options.join(", ")}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function CompatPanel({ compat }: { compat: ApiCompat }) {
  return (
    <section aria-labelledby="compat" className="rounded-xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="compat" className="font-display text-xl font-semibold">Compatibilidade com a vaga</h2>
        {compat.percent !== null && (
          <p className="font-display text-3xl font-semibold text-ink">{compat.percent}%</p>
        )}
      </div>

      {compat.percent === null ? (
        <p className="mt-2 text-sm text-muted">Nenhum requisito foi identificado nesta vaga.</p>
      ) : (
        <>
          <div
            role="progressbar"
            aria-valuenow={compat.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Compatibilidade"
            className="mt-3 h-2 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-pass" style={{ width: `${compat.percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            Seu currículo atende {compat.matched.length} de {compat.total} requisitos identificados.
          </p>

          {compat.missing.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-medium">Não encontrados no currículo</h3>
              <Chips items={compat.missing} tone="missing" />
            </div>
          )}
          {compat.matched.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-medium">Presentes no currículo</h3>
              <Chips items={compat.matched} tone="ok" />
            </div>
          )}
        </>
      )}

      <p className="mt-4 text-xs text-muted">
        Comparação por palavras (sem IA): não entende sentido, não verifica se uma formação foi concluída, e um
        requisito pode estar coberto com outras palavras. O indicador é atualizado quando você salva as alterações.
      </p>
    </section>
  );
}
