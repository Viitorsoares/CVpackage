import type { Metadata } from "next";
import Link from "next/link";
import { getWallet } from "@/lib/credits";
import { creditsLabel, entryTypeLabels, formatPrice } from "@/lib/credits-format";

export const metadata: Metadata = { title: "Créditos" };

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

export default async function CreditsPage() {
  const wallet = await getWallet();

  if (!wallet) {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Créditos</h1>
        <p role="alert" className="mt-4 text-danger">Não foi possível carregar seus créditos. Tente novamente.</p>
      </>
    );
  }

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Créditos</h1>
      <p className="mt-2 max-w-prose text-muted">
        Gerar, ver e editar currículos é grátis. Para baixar, use {creditsLabel(wallet.unlockCost)} por currículo.
        Baixar de novo o mesmo currículo não cobra outra vez.
      </p>

      <section aria-labelledby="balance" className="mt-8 rounded-xl border border-line bg-white p-6">
        <h2 id="balance" className="text-sm font-medium text-muted">Seu saldo</h2>
        <p className="mt-1 font-display text-4xl font-semibold tabular-nums">{creditsLabel(wallet.balance)}</p>
      </section>

      <section aria-labelledby="packages" className="mt-8">
        <h2 id="packages" className="font-display text-xl font-semibold">Comprar créditos</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {wallet.packages.map((pack) => (
            <li key={pack.id} className="flex flex-col rounded-xl border border-line bg-white p-6">
              <p className="font-display text-2xl font-semibold">{creditsLabel(pack.credits)}</p>
              <p className="mt-1 text-lg">{formatPrice(pack.priceCents)}</p>
              <p className="mt-1 text-sm text-muted">
                {formatPrice(pack.priceCents / pack.credits)} por currículo
              </p>
              <button
                type="button"
                disabled
                className="mt-5 rounded-lg bg-cobalt px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                Pagar com Pix (em breve)
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Pagamento somente via Pix.</p>
      </section>

      <section aria-labelledby="statement" className="mt-10 rounded-xl border border-line bg-white p-6">
        <h2 id="statement" className="font-display text-xl font-semibold">Extrato</h2>
        {wallet.entries.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Nenhuma movimentação ainda.</p>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="py-2 font-medium">Data</th>
                <th scope="col" className="py-2 font-medium">Tipo</th>
                <th scope="col" className="py-2 font-medium">Descrição</th>
                <th scope="col" className="py-2 text-right font-medium">Créditos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {wallet.entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 pr-3 whitespace-nowrap">{dateTime.format(new Date(entry.createdAt))}</td>
                  <td className="py-2.5 pr-3">{entryTypeLabels[entry.type]}</td>
                  <td className="py-2.5 pr-3">
                    {entry.resumeId ? (
                      <Link href={`/resumes/${entry.resumeId}`} className="text-cobalt hover:underline">
                        {entry.note ?? "Currículo"}
                      </Link>
                    ) : (
                      (entry.note ?? "—")
                    )}
                  </td>
                  <td
                    className={`py-2.5 text-right font-semibold tabular-nums ${entry.amount > 0 ? "text-pass" : "text-danger"}`}
                  >
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
