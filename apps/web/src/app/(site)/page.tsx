import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { Hero } from "@/components/landing/hero";
import { Benefits, Faq, FinalCta, HowItWorks, Pricing } from "@/components/landing/sections";

export const metadata: Metadata = {
  title: { absolute: "CVpackage · Currículos para ATS feitos para cada vaga" },
  description:
    "Cole a descrição da vaga e a IA monta um currículo otimizado para ATS com o que você já fez, sem inventar nada. Grátis para gerar; pague só para baixar.",
};

export default async function HomePage() {
  const { userId } = await auth();
  const signedIn = Boolean(userId);
  return (
    <>
      <Hero signedIn={signedIn} />
      <HowItWorks />
      <Benefits />
      <Pricing signedIn={signedIn} />
      <Faq />
      <FinalCta signedIn={signedIn} />
    </>
  );
}
