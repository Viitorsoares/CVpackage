import Link from "next/link";
import { formatPrice } from "@/lib/credits-format";
import { BENEFITS, CREDIT_PLANS, FAQ, FINAL_CTA, FREE_PLAN, PLAN_FEATURES, STEPS } from "./content";
import { primaryButton } from "./site-header";

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-cobalt">{eyebrow}</p>
      <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-muted">{text}</p>}
    </div>
  );
}

const Check = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0 text-pass" fill="currentColor">
    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
  </svg>
);

export function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle eyebrow="Como funciona" title="Do perfil ao currículo baixado em 4 passos" />
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative rounded-xl border border-line bg-white p-6">
              <span className="flex size-9 items-center justify-center rounded-full bg-ink font-display text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Benefits() {
  return (
    <section id="beneficios" className="scroll-mt-20 bg-white py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle
          eyebrow="Benefícios"
          title="Mais chances de ser chamado, sem mentir no currículo"
          text="Tudo o que o CVpackage faz para você se candidatar melhor e mais rápido."
        />
        <ul className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit.title} className="flex gap-3">
              <Check />
              <div>
                <h3 className="font-display text-lg font-semibold">{benefit.title}</h3>
                <p className="mt-1 text-sm text-muted">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Pricing({ signedIn }: { signedIn: boolean }) {
  const ctaHref = signedIn ? "/credits" : "/sign-up";
  return (
    <section id="precos" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle
          eyebrow="Preços"
          title="Grátis para criar. Pague só para baixar."
          text="Sem assinatura e sem mensalidade. Compre créditos quando precisar."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <article className="flex flex-col rounded-xl border border-line bg-white p-6">
            <h3 className="font-display text-xl font-semibold">{FREE_PLAN.name}</h3>
            <p className="mt-1 text-sm text-muted">{FREE_PLAN.description}</p>
            <p className="mt-5 font-display text-4xl font-semibold">{FREE_PLAN.price}</p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {FREE_PLAN.features.map((feature) => (
                <li key={feature} className="flex gap-2"><Check />{feature}</li>
              ))}
            </ul>
            <Link
              href={signedIn ? "/home" : "/sign-up"}
              className="mt-8 rounded-lg border border-ink px-4 py-2.5 text-center text-sm font-semibold hover:bg-ink hover:text-white"
            >
              {signedIn ? "Ir para o app" : "Começar grátis"}
            </Link>
          </article>

          {CREDIT_PLANS.map((plan) => (
            <article
              key={plan.credits}
              className={`relative flex flex-col rounded-xl bg-white p-6 ${plan.highlight ? "border-2 border-cobalt shadow-xl shadow-cobalt/10" : "border border-line"}`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-cobalt px-3 py-0.5 text-xs font-semibold text-white">
                  Melhor custo
                </span>
              )}
              <h3 className="font-display text-xl font-semibold">{plan.credits} créditos</h3>
              <p className="mt-1 text-sm text-muted">Para baixar até {plan.credits} currículos.</p>
              <p className="mt-5 font-display text-4xl font-semibold">{formatPrice(plan.priceCents)}</p>
              <p className="text-sm text-muted">
                {formatPrice(Math.round(plan.priceCents / plan.credits))} por currículo · pagamento único
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {PLAN_FEATURES.map((feature) => (
                  <li key={feature} className="flex gap-2"><Check />{feature}</li>
                ))}
              </ul>
              <Link href={ctaHref} className={`${primaryButton} mt-8 py-2.5`}>Comprar com Pix</Link>
            </article>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-muted">
          Desistiu? Você tem até 7 dias após a compra para pedir o reembolso integral.{" "}
          <Link href="/reembolso" className="font-medium text-cobalt hover:underline">Ver política de reembolso</Link>
        </p>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="perguntas" className="scroll-mt-20 bg-white py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionTitle eyebrow="Perguntas frequentes" title="Ainda com dúvidas?" />
        <div className="mt-10 divide-y divide-line rounded-xl border border-line">
          {FAQ.map((item) => (
            <details key={item.question} className="group px-5 py-4">
              <summary className="flex list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.question}
                <span aria-hidden className="text-xl leading-none text-cobalt transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {item.answer}
                {item.question.startsWith("Os créditos expiram") && (
                  <> <Link href="/reembolso" className="font-medium text-cobalt hover:underline">Ver política de reembolso</Link></>
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-2xl bg-ink px-6 py-14 text-center text-white sm:px-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{FINAL_CTA.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/75">{FINAL_CTA.text}</p>
          <Link href={signedIn ? "/home" : "/sign-up"} className={`${primaryButton} mt-8 px-6 py-3 text-base`}>
            {signedIn ? "Ir para o app" : FINAL_CTA.cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
