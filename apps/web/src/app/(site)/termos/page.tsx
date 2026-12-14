import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, PendingNotice } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso">
      <PendingNotice />
      <p>
        Dúvidas? <Link href="/contato" className="font-medium text-cobalt hover:underline">Fale conosco</Link>.
      </p>
    </LegalPage>
  );
}
