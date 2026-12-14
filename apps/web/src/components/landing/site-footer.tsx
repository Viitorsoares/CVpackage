import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_LINKS, SUPPORT_EMAIL } from "./content";

const LEGAL_LINKS = [
  { href: "/termos", label: "Termos de uso" },
  { href: "/privacidade", label: "Política de privacidade" },
  { href: "/reembolso", label: "Política de reembolso" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-ink text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-3 max-w-xs text-sm">Currículos otimizados para ATS, feitos para cada vaga.</p>
        </div>

        <nav aria-label="Produto">
          <h2 className="text-sm font-semibold text-white">Produto</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}><a href={link.href} className="hover:text-white">{link.label}</a></li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal">
          <h2 className="text-sm font-semibold text-white">Legal</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}><Link href={link.href} className="hover:text-white">{link.label}</Link></li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold text-white">Contato</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/contato" className="hover:text-white">Fale conosco</Link></li>
            <li><a href={`mailto:${SUPPORT_EMAIL}`} className="break-all hover:text-white">{SUPPORT_EMAIL}</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-white/60 sm:px-6">
          © {new Date().getFullYear()} CVpackage. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
