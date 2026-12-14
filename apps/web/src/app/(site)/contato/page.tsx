import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/components/landing/content";
import { LegalPage } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Contato" };

export default function ContactPage() {
  return (
    <LegalPage title="Contato">
      <p>Tem uma dúvida, encontrou um problema ou quer pedir um reembolso? Fale com a gente por e-mail.</p>

      <div className="rounded-xl border border-line bg-white p-6">
        <p className="text-sm font-medium text-muted">E-mail de suporte</p>
        <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1 block break-all font-display text-2xl font-semibold text-cobalt hover:underline">
          {SUPPORT_EMAIL}
        </a>
      </div>

      <h2>Para agilizar o atendimento</h2>
      <ul>
        <li>Envie a mensagem a partir do e-mail da sua conta no CVpackage, ou informe qual é ele.</li>
        <li>Se for sobre um pagamento, informe a data e o valor do Pix.</li>
        <li>Se for um erro, descreva o que você fez e, se possível, envie uma captura da tela.</li>
      </ul>

      <p>
        Pedidos de reembolso seguem a nossa{" "}
        <Link href="/reembolso" className="font-medium text-cobalt hover:underline">política de reembolso</Link>.
      </p>
    </LegalPage>
  );
}
