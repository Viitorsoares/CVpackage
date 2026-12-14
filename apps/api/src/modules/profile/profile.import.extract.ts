import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { AppError } from "../../lib/app-error.js";

/** Tamanho máximo do arquivo enviado. */
export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024;
/** Texto além disso é cortado antes de ir para a IA (currículos reais ficam bem abaixo). */
export const MAX_RESUME_TEXT_CHARS = 30_000;
/** Menos que isso (sem espaços) indica PDF escaneado ou arquivo vazio. */
const MIN_RESUME_TEXT_CHARS = 80;

export type ResumeFileFormat = "pdf" | "docx";

/** Formato pelo conteúdo (assinatura do arquivo), não pelo nome ou tipo informado. */
export function detectFormat(file: Buffer): ResumeFileFormat | "doc" | null {
  if (file.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  // DOCX é um ZIP. Se não for um DOCX de verdade, a leitura falha e vira INVALID_FILE.
  if (file.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return "docx";
  // Word 97-2003 (.doc), formato OLE.
  if (file.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) return "doc";
  return null;
}

const invalidFile = () =>
  new AppError(422, "INVALID_FILE", "Não foi possível ler o arquivo. Envie o currículo em PDF ou DOCX.");

async function readText(file: Buffer, format: ResumeFileFormat) {
  try {
    if (format === "pdf") {
      const pdf = await getDocumentProxy(new Uint8Array(file));
      const { text } = await extractText(pdf, { mergePages: true });
      return text;
    }
    const { value } = await mammoth.extractRawText({ buffer: file });
    return value;
  } catch (error) {
    console.error("Falha ao ler currículo enviado:", error instanceof Error ? error.message : error);
    throw invalidFile();
  }
}

/** Remove caracteres de controle e espaços repetidos, mantendo as quebras de linha. */
function normalizeText(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractResumeText(file: Buffer) {
  const format = detectFormat(file);
  if (format === "doc") {
    throw new AppError(
      422,
      "UNSUPPORTED_FILE",
      "Arquivos .doc (Word antigo) não são aceitos. Abra no Word e salve como .docx ou PDF.",
    );
  }
  if (!format) throw invalidFile();

  const text = normalizeText(await readText(file, format));
  if (text.replace(/\s/g, "").length < MIN_RESUME_TEXT_CHARS) {
    throw new AppError(
      422,
      "FILE_WITHOUT_TEXT",
      "Não encontramos texto neste arquivo. Se for um PDF escaneado (imagem), envie a versão em DOCX ou preencha o perfil manualmente.",
    );
  }
  return text.slice(0, MAX_RESUME_TEXT_CHARS);
}

// ---- Dados de contato: tirados do texto ANTES de ir para a IA ----

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>()"]+|\b(?:[\w-]+\.)?(?:linkedin|github)\.com\/[^\s<>()"]+/gi;
// Telefone brasileiro com DDD (com ou sem +55) ou celular sem DDD (9XXXX-XXXX).
// Exige o DDD para números fixos, para não confundir períodos como "2019-2021".
const PHONE = /(?:\+?55[\s.-]?)?(?:\(\d{2}\)|\b\d{2}\b)[\s.-]?9?\d{4}[\s.-]?\d{4}\b|\b9\d{4}-\d{4}\b/g;
const CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g;

export type ImportedContact = {
  phone: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  websiteUrl: string | null;
};

const REMOVED = "[removido]";

const withProtocol = (url: string) => {
  const clean = url.replace(/[.,;:]+$/, "");
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
};

/**
 * Separa e-mail, telefone, links e CPF do texto. Telefone e links preenchem o perfil sem passar
 * pela IA; o texto devolvido vai para a IA sem eles. Nome e cidade não dá para identificar com
 * segurança em texto livre: a IA é instruída a ignorá-los.
 */
export function separateContacts(text: string): { text: string; contact: ImportedContact } {
  const urls = (text.match(URL_PATTERN) ?? []).map(withProtocol);
  const contact: ImportedContact = {
    phone: text.match(PHONE)?.[0]?.trim().slice(0, 30) ?? null,
    linkedinUrl: urls.find((url) => /linkedin\.com/i.test(url)) ?? null,
    githubUrl: urls.find((url) => /(^|\/\/|\.)github\.com/i.test(url)) ?? null,
    websiteUrl: urls.find((url) => !/linkedin\.com|(^|\/\/|\.)github\.com/i.test(url)) ?? null,
  };

  const redacted = text
    .replace(EMAIL, REMOVED)
    .replace(URL_PATTERN, REMOVED)
    .replace(CPF, REMOVED)
    .replace(PHONE, REMOVED);

  return { text: redacted, contact };
}
