import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createTestResume, createTestUser, deleteUsers, warmPool } from "../../test/factories.js";
import { addCredits, getBalance, unlockResume } from "./credits.service.js";

const created: string[] = [];

async function setup(initialCredits = 0) {
  const { user, job } = await createTestUser();
  created.push(user.id);
  if (initialCredits > 0) await addCredits(user.id, { type: "ADJUSTMENT", amount: initialCredits });
  return { userId: user.id, jobId: job.id };
}

function isAppError(code: string, status: number) {
  return (error: unknown) => {
    assert.ok(error instanceof AppError, `esperava AppError, veio ${String(error)}`);
    assert.equal(error.code, code);
    assert.equal(error.statusCode, status);
    return true;
  };
}

after(async () => {
  await deleteUsers(created);
  await prisma.$disconnect();
});

describe("carteira de créditos", () => {
  test("saldo é a soma dos lançamentos", async () => {
    const { userId } = await setup();
    assert.equal(await getBalance(userId), 0);

    await addCredits(userId, { type: "PURCHASE", amount: 100 });
    await addCredits(userId, { type: "ADJUSTMENT", amount: -30 });
    await addCredits(userId, { type: "REFUND", amount: 5 });

    assert.equal(await getBalance(userId), 75);
    const { _sum } = await prisma.creditEntry.aggregate({ where: { userId }, _sum: { amount: true } });
    assert.equal(_sum.amount, 75);
  });

  test("liberar sem saldo responde 402 e não grava nada", async () => {
    const { userId, jobId } = await setup(0);
    const resume = await createTestResume(userId, jobId);

    await assert.rejects(unlockResume(userId, resume.id), isAppError("INSUFFICIENT_CREDITS", 402));
    assert.equal(await prisma.resumeUnlock.count({ where: { resumeId: resume.id } }), 0);
    assert.equal(await prisma.creditEntry.count({ where: { userId } }), 0);
  });

  test("liberar desconta 1 crédito; liberar de novo não cobra", async () => {
    const { userId, jobId } = await setup(3);
    const resume = await createTestResume(userId, jobId);

    const first = await unlockResume(userId, resume.id);
    assert.deepEqual(first, { charged: true, balance: 2 });

    const second = await unlockResume(userId, resume.id);
    assert.deepEqual(second, { charged: false, balance: 2 });

    assert.equal(await getBalance(userId), 2);
    const usage = await prisma.creditEntry.findMany({ where: { userId, type: "USAGE" } });
    assert.equal(usage.length, 1);
    assert.equal(usage[0]?.amount, -1);
    assert.equal(usage[0]?.resumeId, resume.id);
  });

  test("duas liberações simultâneas do MESMO currículo cobram uma vez só", async () => {
    const { userId, jobId } = await setup(5);
    const resume = await createTestResume(userId, jobId);

    await warmPool();
    const results = await Promise.all([unlockResume(userId, resume.id), unlockResume(userId, resume.id)]);

    assert.equal(results.filter((result) => result.charged).length, 1);
    assert.equal(await getBalance(userId), 4);
  });

  test("com saldo 1, duas liberações simultâneas de currículos DIFERENTES: só uma passa", async () => {
    const { userId, jobId } = await setup(1);
    const a = await createTestResume(userId, jobId);
    const b = await createTestResume(userId, jobId);

    await warmPool();
    const results = await Promise.allSettled([unlockResume(userId, a.id), unlockResume(userId, b.id)]);

    const ok = results.filter((result) => result.status === "fulfilled");
    const failed = results.filter((result) => result.status === "rejected");
    assert.equal(ok.length, 1);
    assert.equal(failed.length, 1);
    assert.ok(isAppError("INSUFFICIENT_CREDITS", 402)((failed[0] as PromiseRejectedResult).reason));
    assert.equal(await getBalance(userId), 0);
    assert.equal(await prisma.resumeUnlock.count({ where: { userId } }), 1);
  });

  test("um usuário não libera o currículo de outro (404) nem gasta o crédito", async () => {
    const owner = await setup(0);
    const intruder = await setup(5);
    const resume = await createTestResume(owner.userId, owner.jobId);

    await assert.rejects(unlockResume(intruder.userId, resume.id), isAppError("NOT_FOUND", 404));
    assert.equal(await getBalance(intruder.userId), 5);
    assert.equal(await prisma.resumeUnlock.count({ where: { resumeId: resume.id } }), 0);
  });

  test("débito manual não deixa o saldo negativo", async () => {
    const { userId } = await setup(2);
    await assert.rejects(
      addCredits(userId, { type: "ADJUSTMENT", amount: -3 }),
      isAppError("NEGATIVE_BALANCE", 422),
    );
    assert.equal(await getBalance(userId), 2);
  });

  test("quantidade inválida é recusada", async () => {
    const { userId } = await setup();
    await assert.rejects(addCredits(userId, { type: "ADJUSTMENT", amount: 0 }), isAppError("INVALID_AMOUNT", 400));
    await assert.rejects(addCredits(userId, { type: "ADJUSTMENT", amount: 1.5 }), isAppError("INVALID_AMOUNT", 400));
    await assert.rejects(addCredits(userId, { type: "PURCHASE", amount: -10 }), isAppError("INVALID_AMOUNT", 400));
  });

  test("apagar o currículo liberado mantém o lançamento no extrato (sem estorno)", async () => {
    const { userId, jobId } = await setup(1);
    const resume = await createTestResume(userId, jobId);
    await unlockResume(userId, resume.id);

    await prisma.resume.delete({ where: { id: resume.id } });

    assert.equal(await getBalance(userId), 0);
    const usage = await prisma.creditEntry.findFirst({ where: { userId, type: "USAGE" } });
    assert.ok(usage);
    assert.equal(usage.resumeId, null);
  });

  test("o banco recusa lançamento com quantidade zero", async () => {
    const { userId } = await setup();
    await assert.rejects(prisma.creditEntry.create({ data: { userId, type: "ADJUSTMENT", amount: 0 } }));
  });
});
