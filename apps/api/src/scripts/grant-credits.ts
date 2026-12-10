/**
 * Concessão manual de créditos (testes e suporte). Roda só no terminal do servidor:
 * não existe rota HTTP para isso.
 *
 *   npm run credits:grant -w apps/api -- --email fulano@exemplo.com --amount 10 --note "teste"
 *
 * --amount negativo remove créditos (sem deixar o saldo negativo).
 * --type ADJUSTMENT (padrão) | REFUND
 */
import { parseArgs } from "node:util";
import { AppError } from "../lib/app-error.js";
import { prisma } from "../lib/prisma.js";
import { addCredits } from "../modules/credits/credits.service.js";

const usage =
  'Uso: npm run credits:grant -w apps/api -- --email fulano@exemplo.com --amount 10 [--note "motivo"] [--type ADJUSTMENT|REFUND]';

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      amount: { type: "string" },
      note: { type: "string" },
      type: { type: "string", default: "ADJUSTMENT" },
    },
  });

  const email = values.email?.trim().toLowerCase();
  const amount = Number(values.amount);
  const type = values.type?.toUpperCase();

  if (!email || !Number.isInteger(amount) || amount === 0 || (type !== "ADJUSTMENT" && type !== "REFUND")) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true },
  });
  if (!user) {
    console.error(`Nenhum usuário com o e-mail ${email}. Ele precisa ter entrado no app pelo menos uma vez.`);
    process.exitCode = 1;
    return;
  }

  const { balance } = await addCredits(user.id, {
    type,
    amount,
    note: values.note ?? "Concessão manual",
  });
  console.log(`${amount > 0 ? "+" : ""}${amount} crédito(s) para ${user.email}. Saldo atual: ${balance}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof AppError ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
