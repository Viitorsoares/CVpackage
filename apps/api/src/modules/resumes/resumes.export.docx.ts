import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Tab,
  TabStopType,
  TextRun,
} from "docx";
import {
  achievementTitle,
  contactLine,
  displayName,
  labelsFor,
  languagesText,
  periodText,
} from "./resumes.export.format.js";
import type { ResumeContent } from "./resumes.schemas.js";

/**
 * DOCX A4, coluna única, fonte Calibri, sem tabelas, caixas de texto ou imagens
 * (estruturas que confundem ATS). Bullets usam a lista nativa do Word.
 */

// Medidas do Word em "twips" (1/20 de ponto); A4 = 210 x 297 mm.
const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
const MARGIN = 1000; // ~1,76 cm
const CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;
// Tamanho de fonte em meios-pontos (21 = 10,5 pt).
const SIZE = { name: 40, headline: 24, body: 21, small: 19, section: 20 };

/** XML não aceita caracteres de controle (exceto quebra de linha/tab). */
const xmlSafe = (text: string) => text.normalize("NFC").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "");

const run = (text: string, options: { bold?: boolean; size?: number } = {}) =>
  new TextRun({ text: xmlSafe(text), bold: options.bold, size: options.size ?? SIZE.body });

/** Texto com quebras de linha preservadas (resumo editado pelo usuário). */
function multiline(text: string, size = SIZE.body) {
  return xmlSafe(text)
    .split("\n")
    .map((line, index) => new TextRun({ text: line, size, break: index > 0 ? 1 : undefined }));
}

function section(title: string) {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 280, after: 120 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "555555", space: 2 } },
    children: [new TextRun({ text: xmlSafe(title.toUpperCase()), bold: true, size: SIZE.section, characterSpacing: 20 })],
  });
}

/** Título à esquerda e período alinhado à direita por tabulação (sem tabela). */
function titleWithPeriod(title: string, period: string, spacingBefore: number) {
  return new Paragraph({
    keepNext: true,
    spacing: { before: spacingBefore },
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH }],
    children: [run(title, { bold: true }), new TextRun({ children: [new Tab(), xmlSafe(period)], size: SIZE.body })],
  });
}

export function renderResumeDocx(content: ResumeContent, language: string): Promise<Buffer> {
  const t = labelsFor(language);
  const name = displayName(content.contact);
  const children: Paragraph[] = [];

  children.push(new Paragraph({ children: [run(name, { bold: true, size: SIZE.name })] }));
  if (content.headline) {
    children.push(new Paragraph({ spacing: { before: 40 }, children: [run(content.headline, { size: SIZE.headline })] }));
  }
  const contacts = contactLine(content.contact);
  if (contacts) {
    children.push(new Paragraph({ spacing: { before: 40 }, children: [run(contacts, { size: SIZE.small })] }));
  }

  if (content.summary) {
    children.push(section(t.summary), new Paragraph({ children: multiline(content.summary) }));
  }

  if (content.experiences.length > 0) {
    children.push(section(t.experience));
    content.experiences.forEach((item, index) => {
      children.push(
        titleWithPeriod(`${item.role} · ${item.company}`, periodText(item.startDate, item.endDate, t), index > 0 ? 200 : 0),
      );
      if (item.location) {
        children.push(new Paragraph({ children: [run(item.location, { size: SIZE.small })] }));
      }
      for (const bullet of item.bullets) {
        children.push(new Paragraph({ bullet: { level: 0 }, spacing: { before: 40 }, children: [run(bullet)] }));
      }
      if (item.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { before: 60 },
            children: [
              run(`${t.technologies}: `, { bold: true, size: SIZE.small }),
              run(item.technologies.join(", "), { size: SIZE.small }),
            ],
          }),
        );
      }
    });
  }

  if (content.educations.length > 0) {
    children.push(section(t.education));
    content.educations.forEach((item, index) => {
      children.push(
        titleWithPeriod(
          `${item.degree} – ${item.fieldOfStudy}`,
          periodText(item.startDate, item.endDate, t),
          index > 0 ? 160 : 0,
        ),
        new Paragraph({ children: [run(item.institution)] }),
      );
    });
  }

  if (content.achievements.length > 0) {
    children.push(section(t.achievements));
    content.achievements.forEach((item, index) => {
      children.push(
        new Paragraph({
          keepNext: Boolean(item.description),
          spacing: { before: index > 0 ? 120 : 0 },
          children: [run(achievementTitle(item, t), { bold: true })],
        }),
      );
      if (item.description) children.push(new Paragraph({ children: multiline(item.description) }));
    });
  }

  if (content.skills.length > 0) {
    children.push(section(t.skills), new Paragraph({ children: [run(content.skills.join(", "))] }));
  }

  if (content.languages.length > 0) {
    children.push(section(t.languages), new Paragraph({ children: [run(languagesText(content.languages, language))] }));
  }

  const doc = new Document({
    creator: "CVpackage",
    title: xmlSafe(name),
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: SIZE.body, language: { value: language === "en" ? "en-US" : "pt-BR" } },
          paragraph: { alignment: AlignmentType.LEFT },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_WIDTH, height: A4_HEIGHT },
            margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
