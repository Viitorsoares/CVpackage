import assert from "node:assert/strict";
import { after, afterEach, describe, test } from "node:test";
import { Document, Packer, Paragraph } from "docx";
import PDFDocument from "pdfkit";
import { ZodError } from "zod";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createTestUser, deleteUsers, warmPool } from "../../test/factories.js";
import { setImportAiForTests, type AiImport } from "./profile.import.ai.js";
import { detectFormat, extractResumeText, separateContacts } from "./profile.import.extract.js";
import { confirmImport, normalizeDraft, readResumeFile } from "./profile.import.js";
import { importConfirmSchema, MAX_ACHIEVEMENTS } from "./profile.schemas.js";

const RESUME_LINES = [
  "Maria Exemplo",
  "maria.exemplo@email.com | (11) 98765-4321 | linkedin.com/in/maria-exemplo | https://github.com/mariaex",
  "Desenvolvedora Front-end",
  "Experiência: ACME Tecnologia, Desenvolvedora Front-end, 2019-2021.",
  "Criei componentes em React e TypeScript para o painel de vendas.",
  "Formação: Bacharelado em Ciência da Computação, Universidade Exemplo.",
];

function pdfFrom(lines: string[]) {
  return new Promise<Buffer>((resolve) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    for (const line of lines) doc.text(line);
    doc.end();
  });
}

const docxFrom = (lines: string[]) =>
  Packer.toBuffer(new Document({ sections: [{ children: lines.map((line) => new Paragraph(line)) }] }));

const isAppError = (code: string, status: number) => (error: unknown) => {
  assert.ok(error instanceof AppError, `esperava AppError, veio ${String(error)}`);
  assert.equal(error.code, code);
  assert.equal(error.statusCode, status);
  return true;
};

const emptyAi = (): AiImport => ({
  headline: "",
  summary: "",
  experiences: [],
  educations: [],
  skills: [],
  languages: [],
  achievements: [],
});

const noContact = { phone: null, linkedinUrl: null, githubUrl: null, websiteUrl: null };

describe("importação: leitura do arquivo", () => {
  test("lê o texto de um PDF", async () => {
    const file = await pdfFrom(RESUME_LINES);
    assert.equal(detectFormat(file), "pdf");
    const text = await extractResumeText(file);
    assert.match(text, /ACME Tecnologia/);
    assert.match(text, /React e TypeScript/);
  });

  test("lê o texto de um DOCX", async () => {
    const file = await docxFrom(RESUME_LINES);
    assert.equal(detectFormat(file), "docx");
    const text = await extractResumeText(file);
    assert.match(text, /Ciência da Computação/);
  });

  test("recusa .doc antigo, arquivo que não é PDF/DOCX e ZIP que não é DOCX", async () => {
    await assert.rejects(extractResumeText(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3])), isAppError("UNSUPPORTED_FILE", 422));
    await assert.rejects(extractResumeText(Buffer.from("só um texto qualquer")), isAppError("INVALID_FILE", 422));
    await assert.rejects(
      extractResumeText(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(100)])),
      isAppError("INVALID_FILE", 422),
    );
  });

  test("PDF sem texto (como um escaneado) tem mensagem própria", async () => {
    await assert.rejects(extractResumeText(await pdfFrom([])), isAppError("FILE_WITHOUT_TEXT", 422));
  });
});

describe("importação: dados de contato não vão para a IA", () => {
  test("separa telefone e links, remove e-mail e CPF, mantém períodos", () => {
    const { text, contact } = separateContacts(
      [
        "maria@email.com.br | (11) 98765-4321 | CPF 123.456.789-00",
        "www.linkedin.com/in/maria | github.com/maria | https://maria.dev.",
        "ACME, 2019-2021 e 03/2022 - 12/2023, 40 horas.",
      ].join("\n"),
    );
    assert.deepEqual(contact, {
      phone: "(11) 98765-4321",
      linkedinUrl: "https://www.linkedin.com/in/maria",
      githubUrl: "https://github.com/maria",
      websiteUrl: "https://maria.dev",
    });
    for (const secret of ["maria@", "98765", "123.456", "linkedin", "github", "maria.dev"]) {
      assert.ok(!text.includes(secret), `"${secret}" deveria ter sido removido`);
    }
    assert.match(text, /2019-2021 e 03\/2022 - 12\/2023, 40 horas/);
  });

  test("telefones com +55, sem parênteses e celular sem DDD", () => {
    for (const phone of ["+55 11 91234-5678", "11 3333-4444", "91234-5678"]) {
      const { text, contact } = separateContacts(`Contato: ${phone}.`);
      assert.equal(contact.phone, phone);
      assert.equal(text, "Contato: [removido].");
    }
  });

  test("readResumeFile envia à IA o texto sem contatos e devolve o rascunho com eles", async () => {
    let sentToAi = "";
    setImportAiForTests(async (text) => {
      sentToAi = text;
      return { ...emptyAi(), headline: "Desenvolvedora Front-end" };
    });
    try {
      const draft = await readResumeFile(await docxFrom(RESUME_LINES));
      assert.match(sentToAi, /ACME Tecnologia/);
      assert.ok(!/maria\.exemplo@|98765|linkedin|github/i.test(sentToAi), sentToAi);
      assert.equal(draft.profile.headline, "Desenvolvedora Front-end");
      assert.equal(draft.profile.phone, "(11) 98765-4321");
      assert.equal(draft.profile.linkedinUrl, "https://linkedin.com/in/maria-exemplo");
      assert.equal(draft.profile.githubUrl, "https://github.com/mariaex");
    } finally {
      setImportAiForTests(null);
    }
  });
});

describe("importação: rascunho", () => {
  test("ajusta datas, emprego atual, repetidos e itens vazios", () => {
    const draft = normalizeDraft(
      {
        ...emptyAi(),
        experiences: [
          {
            company: " ACME ",
            role: "Dev",
            location: "",
            startDate: "2021",
            endDate: "2023-02",
            current: true,
            highlights: ["Fiz X", "Fiz X", "  "],
            technologies: ["React", "react", "TypeScript"],
          },
          { company: "", role: "", location: "", startDate: "", endDate: "", current: false, highlights: [], technologies: [] },
        ],
        skills: ["Comunicação", "comunicação", "SQL"],
        languages: [
          { name: "Inglês", level: "C1" },
          { name: "Espanhol", level: null },
        ],
        achievements: [{ type: "COURSE", title: "", description: "sem título" }],
      },
      noContact,
    );
    assert.deepEqual(draft.experiences, [
      {
        company: "ACME",
        role: "Dev",
        location: "",
        startDate: "",
        endDate: "",
        current: true,
        highlights: ["Fiz X"],
        technologies: ["React", "TypeScript"],
      },
    ]);
    assert.deepEqual(draft.skills, ["Comunicação", "SQL"]);
    assert.deepEqual(draft.languages, [
      { name: "Inglês", level: "C1" },
      { name: "Espanhol", level: "" },
    ]);
    assert.deepEqual(draft.achievements, []);
    assert.equal(draft.profile.phone, "");
  });
});

// ---- Confirmação (banco) ----

const created: string[] = [];

afterEach(() => setImportAiForTests(null));
after(async () => {
  await deleteUsers(created);
  await prisma.$disconnect();
});

async function newUser() {
  const { user } = await createTestUser();
  created.push(user.id);
  return user.id;
}

const confirmation = (overrides: object = {}) =>
  importConfirmSchema.parse({
    profile: { headline: "Desenvolvedora Front-end", summary: "Resumo importado.", phone: "(11) 98765-4321" },
    experiences: [
      {
        company: "ACME",
        role: "Desenvolvedora",
        startDate: "2019-03",
        endDate: "2021-06",
        highlights: ["Criei componentes."],
        technologies: ["React"],
      },
    ],
    educations: [
      { institution: "Universidade Exemplo", degree: "Bacharelado", fieldOfStudy: "Ciência da Computação", startDate: "2015-02", endDate: "2018-12" },
    ],
    skills: [{ name: "React" }, { name: "Comunicação" }],
    languages: [{ name: "Inglês", level: "B2" }],
    achievements: [{ type: "CERTIFICATE", title: "AWS Cloud Practitioner", description: "" }],
    ...overrides,
  });

describe("importação: confirmação", () => {
  test("adiciona tudo a um perfil vazio", async () => {
    const userId = await newUser();
    const result = await confirmImport(userId, confirmation());
    assert.deepEqual(result.added, {
      profileFields: 3,
      experiences: 1,
      educations: 1,
      skills: 2,
      languages: 1,
      achievements: 1,
    });
    assert.deepEqual(result.skipped, { duplicates: 0, achievementsOverLimit: 0 });

    const profile = await prisma.profile.findUnique({ where: { userId } });
    assert.equal(profile?.headline, "Desenvolvedora Front-end");
    const [experience] = await prisma.experience.findMany({ where: { userId } });
    assert.equal(experience?.startDate.toISOString(), "2019-03-01T00:00:00.000Z");
  });

  test("não apaga nem troca o que já existe e ignora repetidos (inclusive importar duas vezes)", async () => {
    const userId = await newUser();
    await prisma.profile.create({ data: { userId, headline: "Meu título", summary: null } });
    await prisma.skill.create({ data: { userId, name: "react" } });
    await prisma.experience.create({
      data: { userId, company: "Antiga", role: "Estagiária", startDate: new Date("2017-01-01T00:00:00Z"), highlights: [], technologies: [] },
    });

    const first = await confirmImport(userId, confirmation());
    assert.equal(first.added.skills, 1, "React já existia (sem diferenciar maiúsculas)");
    assert.equal(first.added.profileFields, 2, "só resumo e telefone, que estavam vazios");
    assert.equal(first.skipped.duplicates, 1);

    const profile = await prisma.profile.findUnique({ where: { userId } });
    assert.equal(profile?.headline, "Meu título");
    assert.equal(profile?.summary, "Resumo importado.");

    const second = await confirmImport(userId, confirmation());
    assert.deepEqual(second.added, { profileFields: 0, experiences: 0, educations: 0, skills: 0, languages: 0, achievements: 0 });
    assert.equal(await prisma.experience.count({ where: { userId } }), 2);
    assert.equal(await prisma.skill.count({ where: { userId } }), 2);
  });

  test("respeita o limite de cursos e certificados", async () => {
    const userId = await newUser();
    await prisma.achievement.createMany({
      data: Array.from({ length: MAX_ACHIEVEMENTS - 1 }, (_, i) => ({ userId, type: "COURSE" as const, title: `Curso ${i}` })),
    });
    const result = await confirmImport(
      userId,
      confirmation({
        achievements: [
          { type: "COURSE", title: "Novo A" },
          { type: "COURSE", title: "Novo B" },
          { type: "COURSE", title: "Curso 3" },
        ],
      }),
    );
    assert.equal(result.added.achievements, 1);
    assert.deepEqual(result.skipped, { duplicates: 1, achievementsOverLimit: 1 });
    assert.equal(await prisma.achievement.count({ where: { userId } }), MAX_ACHIEVEMENTS);
  });

  test("grava só no usuário que confirmou", async () => {
    const userId = await newUser();
    const otherId = await newUser();
    await confirmImport(userId, confirmation());
    assert.equal(await prisma.experience.count({ where: { userId: otherId } }), 0);
    assert.equal(await prisma.profile.count({ where: { userId: otherId } }), 0);
  });

  test("duas confirmações ao mesmo tempo não duplicam itens", async () => {
    const userId = await newUser();
    await warmPool();
    await Promise.all([confirmImport(userId, confirmation()), confirmImport(userId, confirmation())]);
    assert.equal(await prisma.experience.count({ where: { userId } }), 1);
    assert.equal(await prisma.achievement.count({ where: { userId } }), 1);
  });

  test("valida cada item com as regras do cadastro manual (data obrigatória)", () => {
    assert.throws(
      () =>
        importConfirmSchema.parse({
          profile: {},
          experiences: [{ company: "ACME", role: "Dev", startDate: "", highlights: [], technologies: [] }],
        }),
      (error: unknown) => error instanceof ZodError && error.issues.some((issue) => issue.path.join(".") === "experiences.0.startDate"),
    );
  });
});
