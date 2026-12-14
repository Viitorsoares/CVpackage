import PDFDocument from "pdfkit";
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
 * PDF A4, coluna única, texto real (selecionável e legível por ATS), fonte padrão
 * Helvetica (embutida em todo leitor de PDF), sem imagens, tabelas ou marca d'água.
 */

const FONT = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";
const MARGIN = 50;
const COLOR = "#000000";

// As fontes padrão do PDF usam a codificação WinAnsi (Windows-1252): cobre todo o português
// (á, ç, ã, õ...) e a pontuação comum. O resto (emojis, setas) seria impresso como lixo.
const WIN_ANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
const REPLACEMENTS: Record<string, string> = { "→": "->", "←": "<-", "≥": ">=", "≤": "<=", "✓": "", "\t": " " };

export function pdfSafe(text: string): string {
  let out = "";
  for (const char of text.normalize("NFC")) {
    const code = char.codePointAt(0) ?? 0;
    if (char === "\n" || (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRA.has(char)) {
      out += char;
    } else if (char in REPLACEMENTS) {
      out += REPLACEMENTS[char];
    }
  }
  return out;
}

export function renderResumePdf(
  content: ResumeContent,
  language: string,
  { compress = true }: { compress?: boolean } = {},
): Promise<Buffer> {
  const t = labelsFor(language);
  const name = pdfSafe(displayName(content.contact));

  const doc = new PDFDocument({
    size: "A4",
    margin: MARGIN,
    compress,
    lang: language === "en" ? "en-US" : "pt-BR",
    info: { Title: name, Author: name, Creator: "CVpackage" },
  });

  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const left = MARGIN;
  const width = doc.page.width - MARGIN * 2;
  const bottom = () => doc.page.height - MARGIN;

  /** Evita deixar um título "órfão" no pé da página. */
  const keepSpace = (points: number) => {
    if (doc.y + points > bottom()) doc.addPage();
  };

  const section = (title: string) => {
    keepSpace(60);
    doc.moveDown(0.8);
    doc.font(FONT_BOLD).fontSize(10).fillColor(COLOR).text(pdfSafe(title.toUpperCase()), left, doc.y, {
      width,
      characterSpacing: 1,
    });
    const lineY = doc.y + 1;
    doc.moveTo(left, lineY).lineTo(left + width, lineY).lineWidth(0.6).strokeColor("#555555").stroke();
    doc.y = lineY + 6;
  };

  /** Título à esquerda e período à direita, na mesma linha (o título vem primeiro no texto). */
  const titleWithPeriod = (title: string, period: string) => {
    keepSpace(40);
    const y = doc.y;
    doc.font(FONT).fontSize(10);
    const periodWidth = doc.widthOfString(period) + 12;
    doc.font(FONT_BOLD).fontSize(10.5).text(title, left, y, { width: width - periodWidth });
    const afterTitle = doc.y;
    doc.font(FONT).fontSize(10).text(period, left, y, { width, align: "right" });
    doc.y = Math.max(afterTitle, doc.y);
    doc.x = left;
  };

  const body = (text: string, size = 10.5) => {
    doc.font(FONT).fontSize(size).text(pdfSafe(text), left, doc.y, { width, lineGap: 1.5 });
  };

  // Cabeçalho
  doc.font(FONT_BOLD).fontSize(20).fillColor(COLOR).text(name, left, MARGIN, { width });
  if (content.headline) {
    doc.moveDown(0.15);
    body(content.headline, 12);
  }
  const contacts = contactLine(content.contact);
  if (contacts) {
    doc.moveDown(0.15);
    body(contacts, 9.5);
  }

  if (content.summary) {
    section(t.summary);
    body(content.summary);
  }

  if (content.experiences.length > 0) {
    section(t.experience);
    content.experiences.forEach((item, index) => {
      if (index > 0) doc.moveDown(0.6);
      titleWithPeriod(pdfSafe(`${item.role} · ${item.company}`), pdfSafe(periodText(item.startDate, item.endDate, t)));
      if (item.location) body(item.location, 9.5);
      if (item.bullets.length > 0) {
        doc.moveDown(0.2);
        doc.font(FONT).fontSize(10.5).list(item.bullets.map(pdfSafe), left, doc.y, {
          width,
          bulletRadius: 1.6,
          bulletIndent: 4,
          textIndent: 12,
          lineGap: 1.5,
        });
        doc.x = left;
      }
      if (item.technologies.length > 0) {
        doc.moveDown(0.2);
        doc.font(FONT_BOLD).fontSize(9.5).text(pdfSafe(`${t.technologies}: `), left, doc.y, { width, continued: true });
        doc.font(FONT).text(pdfSafe(item.technologies.join(", ")));
      }
    });
  }

  if (content.educations.length > 0) {
    section(t.education);
    content.educations.forEach((item, index) => {
      if (index > 0) doc.moveDown(0.5);
      titleWithPeriod(
        pdfSafe(`${item.degree} – ${item.fieldOfStudy}`),
        pdfSafe(periodText(item.startDate, item.endDate, t)),
      );
      body(item.institution, 10);
    });
  }

  if (content.achievements.length > 0) {
    section(t.achievements);
    content.achievements.forEach((item, index) => {
      if (index > 0) doc.moveDown(0.4);
      keepSpace(30);
      doc.font(FONT_BOLD).fontSize(10.5).text(pdfSafe(achievementTitle(item, t)), left, doc.y, { width });
      if (item.description) body(item.description, 10);
    });
  }

  if (content.skills.length > 0) {
    section(t.skills);
    body(content.skills.join(", "));
  }

  if (content.languages.length > 0) {
    section(t.languages);
    body(languagesText(content.languages, language));
  }

  doc.end();
  return done;
}
