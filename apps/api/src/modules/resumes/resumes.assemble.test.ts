import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assembleResume, type ProfileData } from "./resumes.assemble.js";
import { resumeContentSchema, type AiResume } from "./resumes.schemas.js";

const now = new Date("2026-12-10T00:00:00.000Z");

function achievement(id: string, type: "COURSE" | "CERTIFICATE", title: string, description: string | null = null) {
  return { id, userId: "u", type, title, description, createdAt: now, updatedAt: now };
}

const profile: ProfileData = {
  profile: null,
  experiences: [],
  educations: [],
  skills: [],
  languages: [],
  achievements: [
    achievement("a-postgres", "COURSE", "PostgreSQL do zero à otimização", "Modelagem, índices e análise de consultas."),
    achievement("a-aws", "CERTIFICATE", "AWS Certified Cloud Practitioner"),
    achievement("a-photo", "COURSE", "Fotografia digital"),
  ],
};

const contact = {
  name: "Teste",
  email: "teste@exemplo.com",
  phone: null,
  location: null,
  linkedinUrl: null,
  githubUrl: null,
  websiteUrl: null,
};

function ai(achievementIds: string[]): AiResume {
  return {
    language: "pt",
    headline: "Desenvolvedor Back-end",
    summary: "Resumo.",
    requirements: [],
    experiences: [],
    educationIds: [],
    achievementIds,
    skills: [],
  };
}

const titles = (ids: string[], data: ProfileData = profile) =>
  assembleResume(ai(ids), data, contact).content.achievements.map((item) => item.title);

describe("assembleResume: cursos e certificados", () => {
  test("todos entram; os relacionados à vaga (escolhidos pela IA) vêm primeiro, na ordem dela", () => {
    assert.deepEqual(titles(["a-aws", "a-postgres"]), [
      "AWS Certified Cloud Practitioner",
      "PostgreSQL do zero à otimização",
      "Fotografia digital",
    ]);
  });

  test("o texto é copiado exatamente do perfil", () => {
    const { content } = assembleResume(ai(["a-postgres"]), profile, contact);
    assert.deepEqual(content.achievements[0], {
      type: "COURSE",
      title: "PostgreSQL do zero à otimização",
      description: "Modelagem, índices e análise de consultas.",
    });
    assert.deepEqual(content.achievements[1], {
      type: "CERTIFICATE",
      title: "AWS Certified Cloud Practitioner",
      description: null,
    });
  });

  test("nenhum relacionado à vaga: todos entram, na ordem do perfil", () => {
    assert.deepEqual(titles([]), [
      "PostgreSQL do zero à otimização",
      "AWS Certified Cloud Practitioner",
      "Fotografia digital",
    ]);
  });

  test("ids inexistentes ou inventados são descartados, repetidos contam uma vez e nada falta", () => {
    assert.deepEqual(titles(["inventado", "a-photo", "a-photo", "outro-usuario"]), [
      "Fotografia digital",
      "PostgreSQL do zero à otimização",
      "AWS Certified Cloud Practitioner",
    ]);
  });

  test("perfil com o máximo (30): todos cabem no currículo e passam na validação", () => {
    const many: ProfileData = {
      ...profile,
      achievements: Array.from({ length: 30 }, (_, i) => achievement(`id-${i}`, "COURSE", `Curso ${i}`)),
    };
    const { content } = assembleResume(ai(["id-29"]), many, contact);
    assert.equal(content.achievements.length, 30);
    assert.equal(content.achievements[0]?.title, "Curso 29");
    assert.ok(resumeContentSchema.safeParse(content).success);
  });

  test("perfil sem cursos e certificados: lista vazia", () => {
    assert.deepEqual(titles(["a-postgres"], { ...profile, achievements: [] }), []);
  });
});
