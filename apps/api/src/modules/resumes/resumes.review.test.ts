import assert from "node:assert/strict";
import { after, afterEach, describe, test } from "node:test";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createTestResume, createTestUser, deleteUsers } from "../../test/factories.js";
import {
  buildReviewItems,
  resumeTextForReview,
  reviewContentHash,
  reviewPercent,
  reviewView,
  setReviewAiForTests,
  type AiReview,
} from "./resumes.review.js";
import { setResumeAiForTests } from "./resumes.ai.js";
import { generateResume, getResume, reviewResume, saveResumeContent } from "./resumes.service.js";
import type { Requirement, ResumeContent } from "./resumes.schemas.js";

const content: ResumeContent = {
  contact: {
    name: "Maria Exemplo",
    email: "maria@exemplo.com",
    phone: "(11) 98765-4321",
    location: "São Paulo, SP",
    linkedinUrl: "https://linkedin.com/in/maria",
    githubUrl: null,
    websiteUrl: null,
  },
  headline: "Desenvolvedora Back-end | Node.js",
  summary: "Desenvolvedora com foco em APIs.",
  experiences: [
    {
      company: "ACME",
      role: "Desenvolvedora",
      location: null,
      startDate: "2023-01",
      endDate: null,
      bullets: ["Construí APIs REST com Express e PostgreSQL."],
      technologies: ["Node.js", "Express"],
    },
  ],
  educations: [
    { institution: "Universidade Exemplo", degree: "Bacharelado", fieldOfStudy: "Ciência da Computação", startDate: "2020-02", endDate: null },
  ],
  skills: ["Comunicação"],
  languages: [{ name: "Inglês", level: "B1" }],
  achievements: [],
};

const requirement = (name: string, importance: Requirement["importance"] = "REQUIRED"): Requirement => ({
  name,
  category: "OTHER",
  importance,
  alternatives: [],
});

const requirements = [requirement("Back-end com Node.js"), requirement("Inglês avançado"), requirement("Kubernetes", "PREFERRED")];

const item = (index: number, status: AiReview["items"][number]["status"], evidence = "", reason = "motivo") => ({
  index,
  status,
  evidence,
  reason,
});

describe("avaliação com IA: conferência das respostas", () => {
  const text = resumeTextForReview(content);

  test("o texto avaliado não leva nome, e-mail, telefone, cidade nem links", () => {
    for (const secret of ["Maria Exemplo", "maria@", "98765", "São Paulo", "linkedin"]) {
      assert.ok(!text.includes(secret), `"${secret}" não deveria ir para a IA`);
    }
    assert.match(text, /Construí APIs REST/);
    assert.match(text, /Inglês \(Intermediário \(B1\)\)/);
  });

  test("aceita trecho que existe (ignorando maiúsculas, acentos e espaços)", () => {
    const items = buildReviewItems(
      { items: [item(0, "MET", "construi  APIs REST com express"), item(1, "PARTIAL", "Inglês (Intermediário (B1))"), item(2, "NOT_MET")] },
      requirements,
      text,
    );
    assert.deepEqual(items.map((entry) => entry.status), ["MET", "PARTIAL", "NOT_MET"]);
    assert.equal(items[0]?.evidence, "construi  APIs REST com express");
  });

  test("trecho inventado ou vazio vira não atendido", () => {
    const items = buildReviewItems(
      { items: [item(0, "MET", "Cinco anos liderando times de back-end"), item(1, "PARTIAL", ""), item(2, "MET", "ab")] },
      requirements,
      text,
    );
    assert.deepEqual(items.map((entry) => entry.status), ["NOT_MET", "NOT_MET", "NOT_MET"]);
    assert.match(items[0]!.reason, /não apontou um trecho/);
  });

  test("índices inválidos são ignorados, repetidos contam uma vez e requisito sem resposta vira não atendido", () => {
    const items = buildReviewItems(
      { items: [item(7, "MET", "Express"), item(-1, "MET", "Express"), item(0, "MET", "Express"), item(0, "NOT_MET"), item(1.5, "MET", "Express")] },
      requirements,
      text,
    );
    assert.deepEqual(items.map((entry) => entry.status), ["MET", "NOT_MET", "NOT_MET"]);
    assert.equal(items[1]?.reason, "A IA não avaliou este requisito.");
  });

  test("nota: atendido vale 1 e parcial vale meio", () => {
    const statuses = (list: ("MET" | "PARTIAL" | "NOT_MET")[]) => list.map((status) => ({ status }));
    assert.equal(reviewPercent(statuses(["MET", "MET", "MET", "MET", "MET", "MET", "PARTIAL", "PARTIAL", "NOT_MET", "NOT_MET"])), 70);
    assert.equal(reviewPercent(statuses(["PARTIAL"])), 50);
    assert.equal(reviewPercent([]), null);
  });

  test("editar o conteúdo deixa a avaliação desatualizada; mudar só o contato não", () => {
    const stored = { contentHash: reviewContentHash(content), evaluatedAt: "2026-12-10T00:00:00.000Z", model: "x", inputTokens: 1, outputTokens: 1, items: requirements.map((r) => ({ name: r.name, status: "MET" as const, evidence: "Express", reason: "" })) };
    assert.equal(reviewView(stored, content, requirements)?.stale, false);
    assert.equal(reviewView(stored, { ...content, contact: { ...content.contact, phone: null } }, requirements)?.stale, false);
    assert.equal(reviewView(stored, { ...content, skills: ["Comunicação", "Docker"] }, requirements)?.stale, true);
    assert.equal(reviewView(null, content, requirements), null);
    assert.equal(reviewView({ ...stored, items: [] }, content, requirements), null, "avaliação que não bate com os requisitos é ignorada");
  });
});

// ---- Serviço (banco) ----

const created: string[] = [];

afterEach(() => {
  setReviewAiForTests(null);
  setResumeAiForTests(null);
});
after(async () => {
  await deleteUsers(created);
  await prisma.$disconnect();
});

async function newResume(reqs: Requirement[] = requirements) {
  const { user, job } = await createTestUser();
  created.push(user.id);
  const resume = await createTestResume(user.id, job.id, { content });
  await prisma.resume.update({ where: { id: resume.id }, data: { requirements: reqs } });
  return { userId: user.id, resumeId: resume.id };
}

const fakeAi = (output: AiReview, onCall?: (text: string) => void) =>
  setReviewAiForTests(async (input) => {
    onCall?.(input.resumeText);
    return { output, model: "modelo-teste", inputTokens: 100, outputTokens: 50 };
  });

describe("avaliação com IA: serviço", () => {
  test("salva a avaliação sem alterar o currículo", async () => {
    const { userId, resumeId } = await newResume();
    let sent = "";
    fakeAi({ items: [item(0, "MET", "Construí APIs REST com Express"), item(1, "PARTIAL", "Inglês (Intermediário (B1))"), item(2, "NOT_MET")] }, (text) => {
      sent = text;
    });

    const before = await getResume(userId, resumeId);
    const updated = await reviewResume(userId, resumeId);
    assert.deepEqual(updated.content, before.content, "o conteúdo do currículo não muda");
    assert.ok(!sent.includes("maria@exemplo.com"));

    const view = reviewView(updated.aiReview, content, requirements);
    assert.equal(view?.percent, 50);
    assert.equal(view?.stale, false);
    assert.equal(view?.items[0]?.importance, "REQUIRED");
  });

  test("depois de editar e salvar, a avaliação fica desatualizada", async () => {
    const { userId, resumeId } = await newResume();
    fakeAi({ items: [item(0, "MET", "Express")] });
    await reviewResume(userId, resumeId);

    const saved = await saveResumeContent(userId, resumeId, { ...content, summary: "Outro resumo." });
    assert.equal(reviewView(saved.aiReview, { ...content, summary: "Outro resumo." }, requirements)?.stale, true);
  });

  test("currículo de outro usuário: 404 e a IA não é chamada", async () => {
    const { resumeId } = await newResume();
    const { userId: otherId } = await newResume();
    let called = false;
    setReviewAiForTests(async () => {
      called = true;
      throw new Error("não deveria chamar");
    });
    await assert.rejects(reviewResume(otherId, resumeId), (error: unknown) => error instanceof AppError && error.statusCode === 404);
    assert.equal(called, false);
  });

  test("vaga sem requisitos: 422", async () => {
    const { userId, resumeId } = await newResume([]);
    await assert.rejects(reviewResume(userId, resumeId), (error: unknown) => error instanceof AppError && error.code === "NO_REQUIREMENTS");
  });
});

describe("avaliação com IA: automática ao gerar", () => {
  async function userWithProfile() {
    const { user, job } = await createTestUser();
    created.push(user.id);
    const experience = await prisma.experience.create({
      data: {
        userId: user.id,
        company: "ACME",
        role: "Desenvolvedora",
        startDate: new Date("2023-01-01T00:00:00Z"),
        highlights: ["Construí APIs REST com Express."],
        technologies: ["Node.js"],
      },
    });
    setResumeAiForTests(async () => ({
      output: {
        language: "pt",
        headline: "Dev | Node.js",
        summary: "Desenvolvedora back-end.",
        requirements: [{ name: "Node.js", category: "TECHNOLOGY", importance: "REQUIRED", alternatives: [] }],
        experiences: [{ id: experience.id, bullets: ["Construí APIs REST com Express."], technologies: ["Node.js"] }],
        educationIds: [],
        achievementIds: [],
        skills: [],
      },
      model: "modelo-teste",
      inputTokens: 10,
      outputTokens: 10,
    }));
    return { userId: user.id, jobId: job.id };
  }

  test("o currículo gerado já vem com a avaliação da IA", async () => {
    const { userId, jobId } = await userWithProfile();
    let sent = "";
    fakeAi({ items: [item(0, "MET", "Construí APIs REST com Express.")] }, (text) => {
      sent = text;
    });

    const resume = await generateResume(userId, jobId);
    assert.match(sent, /Construí APIs REST com Express/, "avalia o conteúdo recém-gerado");
    const content = (await getResume(userId, resume.id)).content as ResumeContent;
    const view = reviewView(resume.aiReview, content, [requirement("Node.js")]);
    assert.equal(view?.percent, 100);
    assert.equal(view?.stale, false);
  });

  test("se a avaliação falhar, o currículo é entregue mesmo assim (sem avaliação)", async () => {
    const { userId, jobId } = await userWithProfile();
    setReviewAiForTests(async () => {
      throw new AppError(502, "AI_UNAVAILABLE", "fora do ar");
    });
    const resume = await generateResume(userId, jobId);
    assert.equal(resume.aiReview, null);
    assert.equal(await prisma.resume.count({ where: { userId } }), 1);
  });
});
