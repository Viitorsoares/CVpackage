import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_LINKS } from "./content";

export const primaryButton =
  "inline-flex items-center justify-center rounded-lg bg-cobalt px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cobalt-dark";

/** Cabeçalho das páginas públicas. Logado: troca "Entrar/Criar conta" por "Ir para o app". */
export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="CVpackage, página inicial">
          <Logo />
        </Link>

        <nav aria-label="Seções" className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-ink">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {signedIn ? (
            <Link href="/home" className={primaryButton}>Ir para o app</Link>
          ) : (
            <>
              <Link href="/sign-in" className="rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-paper">
                Entrar
              </Link>
              <Link href="/sign-up" className={primaryButton}>Criar conta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
