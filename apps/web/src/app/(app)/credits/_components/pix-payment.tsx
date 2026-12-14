"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ApiPayment } from "@/lib/api-client";
import { creditsLabel, formatPrice } from "@/lib/credits-format";
import { getPaymentAction } from "../actions";

const POLL_MS = 5_000;

function remainingText(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

const finalMessages: Record<Exclude<ApiPayment["status"], "PENDING" | "APPROVED">, string> = {
  EXPIRED: "Este Pix expirou sem pagamento.",
  CANCELLED: "Este Pix foi cancelado.",
  REJECTED: "O pagamento foi recusado.",
  REFUNDED: "Este pagamento foi estornado.",
};

/** Mostra o Pix e confere a situação a cada 5 s até confirmar ou expirar. */
export function PixPayment({ initial }: { initial: ApiPayment }) {
  const router = useRouter();
  const [payment, setPayment] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  const expiresAt = new Date(payment.expiresAt).getTime();
  const pending = payment.status === "PENDING";
  // Depois do prazo, continua conferindo por 2 min (um Pix pago no último segundo ainda confirma).
  const polling = pending && now < expiresAt + 2 * 60_000;

  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pending]);

  useEffect(() => {
    if (!polling) return;
    let active = true;
    const timer = setInterval(async () => {
      const latest = await getPaymentAction(payment.id);
      if (!active || !latest) return;
      setPayment(latest);
      // Atualiza o saldo da barra lateral (renderizada no servidor).
      if (latest.status === "APPROVED") router.refresh();
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [polling, payment.id, router]);

  async function copy() {
    if (!payment.pixCode) return;
    try {
      await navigator.clipboard.writeText(payment.pixCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  const summary = `${creditsLabel(payment.credits)} · ${formatPrice(payment.amountCents)}`;

  if (payment.status === "APPROVED") {
    return (
      <section role="status" className="rounded-xl border border-pass/40 bg-pass/5 p-6">
        <h2 className="font-display text-xl font-semibold text-pass">Pagamento confirmado</h2>
        <p className="mt-2">{creditsLabel(payment.credits)} foram adicionados ao seu saldo.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/jobs" className="rounded-lg bg-cobalt px-4 py-2.5 text-sm font-medium text-white hover:bg-cobalt-dark">
            Ir para as vagas
          </Link>
          <Link href="/credits" className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium hover:border-ink">
            Ver extrato
          </Link>
        </div>
      </section>
    );
  }

  if (payment.status !== "PENDING") {
    return (
      <section className="rounded-xl border border-line bg-white p-6">
        <h2 className="font-display text-xl font-semibold">{finalMessages[payment.status]}</h2>
        <p className="mt-2 text-muted">{summary}. Nenhum valor foi cobrado por este Pix.</p>
        <Link href="/credits" className="mt-5 inline-block rounded-lg bg-cobalt px-4 py-2.5 text-sm font-medium text-white hover:bg-cobalt-dark">
          Gerar um novo Pix
        </Link>
      </section>
    );
  }

  const expired = now >= expiresAt;

  return (
    <section className="rounded-xl border border-line bg-white p-6">
      <p className="text-sm text-muted">{summary}</p>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        {payment.pixQrBase64 && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem em base64 vinda da API
          <img
            src={`data:image/png;base64,${payment.pixQrBase64}`}
            alt="QR Code do Pix"
            width={208}
            height={208}
            className="rounded-lg border border-line"
          />
        )}
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>Abra o app do seu banco e escolha pagar com Pix.</li>
          <li>Escaneie o QR Code ou use o código &quot;copia e cola&quot; abaixo.</li>
          <li>Confirme o pagamento. Os créditos entram automaticamente nesta página.</li>
        </ol>
      </div>

      {payment.pixCode && (
        <div className="mt-6">
          <label htmlFor="pix-code" className="text-sm font-medium">Pix copia e cola</label>
          <div className="mt-1 flex gap-2">
            <input
              id="pix-code"
              readOnly
              value={payment.pixCode}
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 py-2 font-mono text-xs"
            />
            <button
              type="button"
              onClick={copy}
              className="shrink-0 rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-cobalt-dark"
            >
              {copied ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>
      )}

      <p role="status" aria-live="polite" className="mt-6 text-sm">
        {expired ? (
          <span className="text-danger">
            O prazo deste Pix acabou. Se você já pagou, aguarde alguns instantes; senão, gere um novo Pix.
          </span>
        ) : (
          <span className="text-muted">
            Aguardando pagamento · expira em <span className="font-semibold tabular-nums text-ink">{remainingText(expiresAt - now)}</span>
          </span>
        )}
      </p>
    </section>
  );
}
