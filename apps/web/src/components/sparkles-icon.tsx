/**
 * Estrelas de quatro pontas que marcam as ações feitas pela IA (gerar e avaliar).
 * Usa a cor do texto (`currentColor`), então acompanha o estilo de cada botão.
 */
export function SparklesIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`}>
      {/* Estrela grande */}
      <path d="M9.5 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5C8.9 12.6 6.9 10.6 3 10c3.9-.6 5.9-2.6 6.5-6.5Z" />
      {/* Estrela média, acima à direita */}
      <path d="M18 2c.35 2.1 1.4 3.15 3.5 3.5-2.1.35-3.15 1.4-3.5 3.5-.35-2.1-1.4-3.15-3.5-3.5 2.1-.35 3.15-1.4 3.5-3.5Z" />
      {/* Estrela pequena, abaixo à direita */}
      <path d="M17.5 15c.25 1.5 1 2.25 2.5 2.5-1.5.25-2.25 1-2.5 2.5-.25-1.5-1-2.25-2.5-2.5 1.5-.25 2.25-1 2.5-2.5Z" />
    </svg>
  );
}
