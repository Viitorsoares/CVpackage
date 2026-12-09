import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { getCurrentUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Início" };

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div role="alert" className="rounded-xl border border-danger/40 bg-white p-6">
        <h1 className="font-display text-2xl font-semibold">Não foi possível carregar sua conta</h1>
        <p className="mt-2 text-muted">
          Você está conectado, mas a API não respondeu. Confirme que ela está em execução e tente
          de novo.
        </p>
        <Link
          href="/home"
          className="mt-5 inline-block rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark"
        >
          Tentar de novo
        </Link>
      </div>
    );
  }

  const firstName = user.name?.split(" ")[0];

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        Olá, {firstName ?? "bem-vindo"}.
      </h1>
      <p className="mt-3 max-w-prose text-lg text-muted">Sua conta no CVpackage está pronta.</p>

      <Link
        href="/profile"
        className="mt-10 flex items-center justify-between gap-4 rounded-xl border border-cobalt/30 bg-white p-6 transition-colors hover:border-cobalt"
      >
        <div>
          <h2 className="font-display text-xl font-semibold">Monte seu perfil profissional</h2>
          <p className="mt-1 text-sm text-muted">
            Experiências, formação e competências: a base dos seus currículos.
          </p>
        </div>
        <span className="shrink-0 text-sm font-medium text-cobalt">Abrir perfil →</span>
      </Link>

      <section aria-labelledby="account" className="mt-6 rounded-xl border border-line bg-white p-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} email={user.email} imageUrl={user.imageUrl} size={48} />
          <h2 id="account" className="font-display text-xl font-semibold">
            Sua conta
          </h2>
        </div>
        <dl className="mt-6 divide-y divide-line text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Nome</dt>
            <dd className="font-medium">{user.name ?? "Não informado"}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">E-mail</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Conta criada em</dt>
            <dd className="font-medium">
              {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date(user.createdAt))}
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}
