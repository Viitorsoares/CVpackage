import { Logo } from "./logo";

/** Linha do documento ilustrativo; "match" destaca um requisito atendido. */
function Row({ width, match = false }: { width: string; match?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`h-2.5 rounded-full ${match ? "bg-cobalt/25" : "bg-line"}`}
        style={{ width }}
      />
      {match && (
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
          <circle cx="8" cy="8" r="8" fill="#0e9f6e" />
          <path d="M4.5 8.2l2.3 2.3 4.7-4.8" fill="none" stroke="#fff" strokeWidth="1.6" />
        </svg>
      )}
    </div>
  );
}

export function AuthAside() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
      <Logo tone="light" />

      <div className="max-w-md">
        <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight">
          Um currículo para cada vaga.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-white/75">
          Reúna sua experiência uma vez e gere versões que os sistemas ATS conseguem ler e que
          destacam o que cada empresa procura.
        </p>
      </div>

      <div aria-hidden="true" className="relative ml-auto mr-4 w-72 -rotate-2">
        <div className="rounded-lg bg-white p-6 shadow-2xl">
          <div className="mb-5 h-3.5 w-32 rounded-full bg-ink" />
          <div className="space-y-3">
            <Row width="90%" />
            <Row width="70%" match />
            <Row width="82%" />
            <Row width="60%" match />
            <Row width="76%" />
            <Row width="52%" match />
          </div>
        </div>
      </div>
    </aside>
  );
}
