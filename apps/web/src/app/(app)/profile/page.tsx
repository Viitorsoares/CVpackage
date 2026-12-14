import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { apiFetch, type ApiProfileData } from "@/lib/api-client";
import { getAuthToken } from "@/lib/current-user";
import { AchievementsSection } from "./_components/achievements-section";
import { EducationSection } from "./_components/education-section";
import { ExperienceSection } from "./_components/experience-section";
import { ImportSection } from "./_components/import-section";
import { PersonalForm } from "./_components/personal-form";
import { LanguagesSection } from "./_components/languages-section";
import { SkillsSection } from "./_components/skills-section";

export const metadata: Metadata = { title: "Meu currículo" };

/** Tecnologias das experiências que ainda não estão em Competências. */
function suggestSkills(data: ApiProfileData) {
  const known = new Set(data.skills.map((skill) => skill.name.toLowerCase()));
  const suggestions = new Map<string, string>();
  for (const experience of data.experiences) {
    for (const tech of experience.technologies) {
      const key = tech.toLowerCase();
      if (!known.has(key) && !suggestions.has(key)) suggestions.set(key, tech);
    }
  }
  return [...suggestions.values()];
}

export default async function ProfilePage() {
  const token = await getAuthToken();
  if (!token) redirect("/sign-in");

  let data: ApiProfileData;
  try {
    data = await apiFetch<ApiProfileData>("/api/profile", token);
  } catch (error) {
    console.error("Falha ao carregar /api/profile:", error);
    return (
      <div role="alert" className="rounded-xl border border-danger/40 bg-white p-6">
        <h1 className="font-display text-2xl font-semibold">Não foi possível carregar seu perfil</h1>
        <p className="mt-2 text-muted">Confirme que a API está em execução e tente de novo.</p>
        <Link href="/profile" className="mt-5 inline-block rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white hover:bg-cobalt-dark">
          Tentar de novo
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Meu currículo</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        Preencha uma vez. Essas informações alimentam todos os seus currículos.
      </p>

      <div className="mt-10 space-y-6">
        <ImportSection />
        <PersonalForm profile={data.profile} />
        <ExperienceSection items={data.experiences} />
        <EducationSection items={data.educations} />
        <AchievementsSection items={data.achievements} />
        <LanguagesSection items={data.languages} />
        <SkillsSection items={data.skills} suggestions={suggestSkills(data)} />
      </div>
    </>
  );
}
