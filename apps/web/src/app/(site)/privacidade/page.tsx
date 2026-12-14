import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, PendingNotice } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Política de privacidade">
      <PendingNotice />
      <p>
        Dúvidas? <Link href="/contato" className="font-medium text-cobalt hover:underline">Fale conosco</Link>.
      </p>
    </LegalPage>
  );
}
