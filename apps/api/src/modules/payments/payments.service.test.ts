import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createFakePixProvider } from "../../test/fake-pix-provider.js";
import { createTestUser, deleteUsers, warmPool } from "../../test/factories.js";
import { getBalance } from "../credits/credits.service.js";
import { setPixProviderForTests } from "./payments.provider.js";
import { applyProviderPayment, createPixPayment, getPaymentForUser, PIX_TTL_MS } from "./payments.service.js";

const fake = createFakePixProvider();
const created: string[] = [];

before(() => setPixProviderForTests(fake.provider));
after(async () => {
  await deleteUsers(created);
  await prisma.$disconnect();
});

async function newUser() {
  const { user } = await createTestUser();
  created.push(user.id);
  return user;
}

const isAppError = (code: string, status: number) => (error: unknown) => {
  assert.ok(error instanceof AppError, `esperava AppError, veio ${String(error)}`);
  assert.equal(error.code, code);
  assert.equal(error.statusCode, status);
  return true;
};

const entriesOf = (userId: string) => prisma.creditEntry.findMany({ where: { userId } });

describe("criação do Pix", () => {
  test("usa preço e créditos do pacote (servidor), o e-mail do usuário e validade de 30 min", async () => {
    const user = await newUser();
    const before = Date.now();
    const payment = await createPixPayment(user.id, "pack-100");

    assert.equal(payment.credits, 100);
    assert.equal(payment.amountCents, 1490);
    assert.equal(payment.status, "PENDING");
    assert.ok(payment.pixCode.length > 0);

    const sent = fake.created.at(-1);
    assert.equal(sent?.paymentId, payment.id);
    assert.equal(sent?.amountCents, 1490);
    assert.equal(sent?.payerEmail, user.email);
    const ttl = payment.expiresAt.getTime() - before;
    assert.ok(ttl > PIX_TTL_MS - 5_000 && ttl <= PIX_TTL_MS + 5_000, `validade inesperada: ${ttl}ms`);

    const big = await createPixPayment(user.id, "pack-400");
    assert.equal(big.amountCents, 3990);
    assert.equal(big.credits, 400);
  });

  test("reaproveita o Pix pendente do mesmo pacote em vez de criar outro", async () => {
    const user = await newUser();
    const first = await createPixPayment(user.id, "pack-100");
    const calls = fake.created.length;
    const second = await createPixPayment(user.id, "pack-100");

    assert.equal(second.id, first.id);
    assert.equal(fake.created.length, calls, "não deveria chamar o provedor de novo");
  });

  test("pacote inexistente é recusado", async () => {
    const user = await newUser();
    await assert.rejects(createPixPayment(user.id, "pack-999"), isAppError("INVALID_PACKAGE", 400));
  });
});

describe("confirmação do pagamento", () => {
  test("aprovado: lança os créditos uma única vez, mesmo consultando de novo", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved");

    const first = await getPaymentForUser(user.id, payment.id);
    assert.equal(first.status, "APPROVED");
    assert.ok(first.paidAt);
    assert.ok(first.creditEntryId);

    await getPaymentForUser(user.id, payment.id);
    await applyProviderPayment(payment.id, await fake.provider.getPayment(payment.providerPaymentId));

    assert.equal(await getBalance(user.id), 100);
    const entries = await entriesOf(user.id);
    assert.equal(entries.length, 1);
    assert.equal(entries[0]?.type, "PURCHASE");
  });

  test("webhook e consulta da página ao mesmo tempo: créditos lançados uma vez só", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-400");
    fake.setStatus(payment.providerPaymentId, "approved");
    const remote = await fake.provider.getPayment(payment.providerPaymentId);

    // Várias chegadas simultâneas (avisos repetidos do provedor + consultas da página).
    // Sem a trava do pagamento, este teste credita 8 vezes (verificado).
    await warmPool();
    await Promise.all([
      ...Array.from({ length: 8 }, () => applyProviderPayment(payment.id, remote)),
      getPaymentForUser(user.id, payment.id),
      getPaymentForUser(user.id, payment.id),
    ]);

    assert.equal(await getBalance(user.id), 400);
    assert.equal((await entriesOf(user.id)).length, 1);
  });

  test("valor pago diferente do pacote: não credita e fica pendente para revisão", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved", { amountCents: 100 });

    const result = await getPaymentForUser(user.id, payment.id);
    assert.equal(result.status, "PENDING");
    assert.equal(await getBalance(user.id), 0);
  });

  test("referência externa de outro pagamento: nada muda", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved", { externalReference: crypto.randomUUID() });

    const result = await getPaymentForUser(user.id, payment.id);
    assert.equal(result.status, "PENDING");
    assert.equal(await getBalance(user.id), 0);
  });

  test("pendente continua pendente e não credita", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    const result = await getPaymentForUser(user.id, payment.id);
    assert.equal(result.status, "PENDING");
    assert.equal(await getBalance(user.id), 0);
  });

  test("cancelado depois da validade vira EXPIRADO; antes, CANCELADO; nenhum credita", async () => {
    const user = await newUser();
    const expired = await createPixPayment(user.id, "pack-100");
    fake.setStatus(expired.providerPaymentId, "cancelled");
    const later = new Date(expired.expiresAt.getTime() + 60_000);
    const r1 = await applyProviderPayment(expired.id, await fake.provider.getPayment(expired.providerPaymentId), later);
    assert.equal(r1.status, "EXPIRED");

    const cancelled = await createPixPayment(user.id, "pack-400");
    fake.setStatus(cancelled.providerPaymentId, "cancelled");
    const r2 = await applyProviderPayment(cancelled.id, await fake.provider.getPayment(cancelled.providerPaymentId));
    assert.equal(r2.status, "CANCELLED");

    assert.equal(await getBalance(user.id), 0);
  });

  test("rejeitado não credita", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "rejected");
    assert.equal((await getPaymentForUser(user.id, payment.id)).status, "REJECTED");
    assert.equal(await getBalance(user.id), 0);
  });

  test("estorno depois de creditado marca REFUNDED e mantém os créditos (revisão manual)", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved");
    await getPaymentForUser(user.id, payment.id);

    fake.setStatus(payment.providerPaymentId, "refunded");
    const result = await applyProviderPayment(payment.id, await fake.provider.getPayment(payment.providerPaymentId));
    assert.equal(result.status, "REFUNDED");
    assert.equal(await getBalance(user.id), 100);
  });

  test("um usuário não vê o pagamento de outro (404)", async () => {
    const owner = await newUser();
    const intruder = await newUser();
    const payment = await createPixPayment(owner.id, "pack-100");
    await assert.rejects(getPaymentForUser(intruder.id, payment.id), isAppError("NOT_FOUND", 404));
  });

  test("provedor fora do ar: a consulta devolve o último estado conhecido, sem erro", async () => {
    const user = await newUser();
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setFailGet(true);
    try {
      const result = await getPaymentForUser(user.id, payment.id);
      assert.equal(result.status, "PENDING");
    } finally {
      fake.setFailGet(false);
    }
  });
});
