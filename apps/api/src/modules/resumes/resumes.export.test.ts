import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createTestResume, createTestUser, deleteUsers } from "../../test/factories.js";
import { addCredits, unlockResume } from "../credits/credits.service.js";
import { renderResumeDocx } from "./resumes.export.docx.js";
import { exportFileName } from "./resumes.export.format.js";
import { pdfSafe, renderResumePdf } from "./resumes.export.pdf.js";
import type { ResumeContent } from "./resumes.schemas.js";
import { exportResume } from "./resumes.service.js";

const content: ResumeContent = {
  contact: {
    name: "Conceição Araújo",
    email: "conceicao@exemplo.com",
    phone: "(11) 91234-5678",
    location: "São Paulo, SP",
    linkedinUrl: "https://linkedin.com/in/conceicao",
    githubUrl: null,
    websiteUrl: null,
  },
  headline: "Desenvolvedora Front-end",
  summary: "Experiência com aplicações web acessíveis.\nFoco em React e Next.js.",
  experiences: [
    {
      company: "Açaí Tech",
      role: "Desenvolvedora",
      location: "Remoto",
      startDate: "2022-03",
      endDate: null,
      bullets: ["Migração para Next.js com ganho de 40% no carregamento", "Criação de testes automatizados"],
      technologies: ["React", "TypeScript"],
    },
  ],
  educations: [
    {
      institution: "Fatec São Paulo",
      degree: "Tecnólogo",
      fieldOfStudy: "Análise e Desenvolvimento de Sistemas",
      startDate: "2019-02",
      endDate: "2021-12",
    },
  ],
  skills: ["Comunicação", "Trabalho em equipe"],
  languages: [
    { name: "Português", level: "NATIVE" },
    { name: "Inglês", level: "B2" },
  ],
  achievements: [
    { type: "CERTIFICATE", title: "AWS Certified Cloud Practitioner", description: null },
    { type: "COURSE", title: "PostgreSQL do zero à otimização", description: "Modelagem, índices e análise de consultas." },
  ],
};

/** Extrai o texto de um PDF NÃO comprimido do pdfkit (strings hex dentro de TJ, em WinAnsi). */
function pdfText(buffer: Buffer) {
  const raw = buffer.toString("latin1");
  const decoder = new TextDecoder("windows-1252");
  const lines: string[] = [];
  for (const match of raw.matchAll(/\[(.*?)\] TJ/gs)) {
    const parts = [...(match[1] ?? "").matchAll(/<([0-9a-fA-F]*)>/g)].map((hex) =>
      decoder.decode(Buffer.from(hex[1] ?? "", "hex")),
    );
    lines.push(parts.join(""));
  }
  return lines.join("\n");
}

function docxText(buffer: Buffer) {
  const files = unzipSync(new Uint8Array(buffer));
  const xml = files["word/document.xml"];
  assert.ok(xml, "DOCX sem word/document.xml");
  const doc = strFromU8(xml);
  return {
    xml: doc,
    text: [...doc.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" "),
  };
}

describe("arquivos exportados", () => {
  test("PDF: A4, texto real e acentos preservados", async () => {
    const pdf = await renderResumePdf(content, "pt", { compress: false });
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.match(pdf.toString("latin1"), /\/MediaBox \[0 0 595\.28 841\.89\]/, "página deveria ser A4");

    const text = pdfText(pdf);
    for (const expected of [
      "Conceição Araújo",
      "Desenvolvedora Front-end",
      "Desenvolvedora · Açaí Tech",
      "EXPERIÊNCIA PROFISSIONAL",
      "Análise e Desenvolvimento de Sistemas",
      "Comunicação, Trabalho em equipe",
      "Português (Nativo), Inglês (Intermediário avançado (B2))",
      "mar. de 2022 – atual",
      "CURSOS E CERTIFICAÇÕES",
      "AWS Certified Cloud Practitioner · Certificado",
      "PostgreSQL do zero à otimização · Curso",
      "Modelagem, índices e análise de consultas.",
    ]) {
      assert.ok(text.includes(expected), `PDF sem o texto "${expected}"\n---\n${text}`);
    }
  });

  test("PDF comprimido (padrão) também é válido", async () => {
    const pdf = await renderResumePdf(content, "pt");
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.ok(pdf.toString("latin1").trimEnd().endsWith("%%EOF"));
  });

  test("DOCX: A4, Calibri, bullets nativos, sem tabelas e com acentos", async () => {
    const docx = await renderResumeDocx(content, "pt");
    assert.equal(docx.subarray(0, 2).toString(), "PK");

    const { xml, text } = docxText(docx);
    assert.match(xml, /<w:pgSz w:w="11906" w:h="16838"/, "página deveria ser A4");
    assert.doesNotMatch(xml, /<w:tbl>/, "não deve usar tabelas");
    assert.match(xml, /<w:tab\/>/, "período deveria vir após uma tabulação");
    assert.match(xml, /<w:numPr>/, "bullets deveriam ser lista nativa do Word");

    const styles = strFromU8(unzipSync(new Uint8Array(docx))["word/styles.xml"] ?? new Uint8Array());
    assert.match(styles, /Calibri/);

    for (const expected of [
      "Conceição Araújo",
      "Desenvolvedora · Açaí Tech",
      "EXPERIÊNCIA PROFISSIONAL",
      "Comunicação, Trabalho em equipe",
      "CURSOS E CERTIFICAÇÕES",
      "PostgreSQL do zero à otimização · Curso",
    ]) {
      assert.ok(text.includes(expected), `DOCX sem o texto "${expected}"`);
    }
  });

  test("currículo em inglês usa títulos e datas em inglês", async () => {
    const pdf = pdfText(await renderResumePdf(content, "en", { compress: false }));
    assert.ok(pdf.includes("PROFESSIONAL EXPERIENCE"));
    assert.ok(pdf.includes("Mar 2022 – Present"), pdf);
    assert.ok(pdf.includes("Inglês (Upper intermediate (B2))"));
    assert.ok(pdf.includes("COURSES AND CERTIFICATIONS"));
    assert.ok(pdf.includes("AWS Certified Cloud Practitioner · Certificate"));

    const { text } = docxText(await renderResumeDocx(content, "en"));
    assert.ok(text.includes("PROFESSIONAL EXPERIENCE"));
  });

  test("currículo mínimo (sem resumo, experiências, idiomas) gera os dois arquivos", async () => {
    const minimal: ResumeContent = {
      contact: { name: "", email: "so-email@exemplo.com", phone: null, location: null, linkedinUrl: null, githubUrl: null, websiteUrl: null },
      headline: null,
      summary: null,
      experiences: [],
      educations: [],
      skills: [],
      languages: [],
      achievements: [],
    };
    assert.ok(pdfText(await renderResumePdf(minimal, "pt", { compress: false })).includes("so-email@exemplo.com"));
    assert.ok(docxText(await renderResumeDocx(minimal, "pt")).text.includes("so-email@exemplo.com"));
  });

  test("pdfSafe mantém português e remove o que a Helvetica não imprime", () => {
    assert.equal(pdfSafe("Ação – “ótimo” • 10€"), "Ação – “ótimo” • 10€");
    assert.equal(pdfSafe("Acentos decompostos: ão"), "Acentos decompostos: ão");
    assert.equal(pdfSafe("Deploy 🚀 rápido → produção"), "Deploy  rápido -> produção");
  });

  test("nome do arquivo só com ASCII", () => {
    assert.equal(
      exportFileName("Conceição Araújo", "Dev Front-end (Pleno) / React", "pt", "pdf"),
      "Curriculo - Conceicao Araujo - Dev Front-end Pleno React.pdf",
    );
    assert.equal(exportFileName("", "Engineer", "en", "docx"), "Resume - Engineer.docx");
  });
});

describe("exportResume (regras de acesso)", () => {
  const created: string[] = [];

  after(async () => {
    await deleteUsers(created);
    await prisma.$disconnect();
  });

  async function setup() {
    const { user, job } = await createTestUser();
    created.push(user.id);
    const resume = await createTestResume(user.id, job.id, { content });
    return { userId: user.id, resumeId: resume.id };
  }

  const isAppError = (code: string, status: number) => (error: unknown) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.code, code);
    assert.equal(error.statusCode, status);
    return true;
  };

  test("sem liberação responde 402", async () => {
    const { userId, resumeId } = await setup();
    await assert.rejects(exportResume(userId, resumeId, "pdf"), isAppError("RESUME_LOCKED", 402));
  });

  test("currículo de outro usuário responde 404, mesmo liberado", async () => {
    const owner = await setup();
    await addCredits(owner.userId, { type: "ADJUSTMENT", amount: 1 });
    await unlockResume(owner.userId, owner.resumeId);
    const intruder = await setup();

    await assert.rejects(exportResume(intruder.userId, owner.resumeId, "pdf"), isAppError("NOT_FOUND", 404));
  });

  test("liberado: gera PDF e DOCX quantas vezes quiser, sem gastar crédito", async () => {
    const { userId, resumeId } = await setup();
    await addCredits(userId, { type: "ADJUSTMENT", amount: 1 });
    await unlockResume(userId, resumeId);

    const pdf = await exportResume(userId, resumeId, "pdf");
    assert.equal(pdf.mimeType, "application/pdf");
    assert.equal(pdf.fileName, "Curriculo - Conceicao Araujo - Dev.pdf");
    assert.equal(pdf.file.subarray(0, 5).toString(), "%PDF-");

    const docx = await exportResume(userId, resumeId, "docx");
    assert.equal(docx.fileName, "Curriculo - Conceicao Araujo - Dev.docx");
    await exportResume(userId, resumeId, "pdf");

    const { _sum } = await prisma.creditEntry.aggregate({ where: { userId }, _sum: { amount: true } });
    assert.equal(_sum.amount, 0, "baixar não pode gastar crédito");
  });

  test("currículo antigo, sem os campos languages e achievements, também exporta", async () => {
    const { user, job } = await createTestUser();
    created.push(user.id);
    const { languages: _omit, achievements: _omit2, ...legacy } = content;
    const resume = await createTestResume(user.id, job.id, { content: legacy });
    await addCredits(user.id, { type: "ADJUSTMENT", amount: 1 });
    await unlockResume(user.id, resume.id);

    const { file } = await exportResume(user.id, resume.id, "docx");
    assert.equal(file.subarray(0, 2).toString(), "PK");
  });
});
