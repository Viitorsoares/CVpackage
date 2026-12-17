import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, test } from "node:test";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { addCredits, getBalance } from "../credits/credits.service.js";
import { createTestUser, deleteUsers, warmPool } from "../../test/factories.js";
import { syncUserFromClerk, type ClerkIdentity } from "./users.service.js";

const created: string[] = [];
after(() => deleteUsers(created));

function identity(overrides: Partial<ClerkIdentity> = {}): ClerkIdentity {
  return {
    clerkId: `user_test_${randomUUID()}`,
    email: `sync-${randomUUID()}@exemplo.test`,
    emailVerified: true,
    name: "Pessoa Teste",
    imageUrl: null,
    ...overrides,
  };
}

describe("syncUserFromClerk", () => {
  test("cria o usuário no primeiro acesso, com e-mail em minúsculas", async () => {
    const data = identity({ email: `Maiusculas-${randomUUID()}@Exemplo.Test` });
    const user = await syncUserFromClerk(data);
    created.push(user.id);
    assert.equal(user.clerkId, data.clerkId);
    assert.equal(user.email, data.email.toLowerCase());
  });

  test("é idempotente para a mesma identidade", async () => {
    const data = identity();
    const first = await syncUserFromClerk(data);
    created.push(first.id);
    const second = await syncUserFromClerk(data);
    assert.equal(second.id, first.id);
  });

  test("e-mail verificado já cadastrado com outra identidade: religa e mantém os dados", async () => {
    const { user: old } = await createTestUser();
    created.push(old.id);
    await addCredits(old.id, { type: "ADJUSTMENT", amount: 7, note: "teste" });

    const fresh = identity({ email: old.email.toUpperCase() });
    const user = await syncUserFromClerk(fresh);

    assert.equal(user.id, old.id);
    assert.equal(user.clerkId, fresh.clerkId);
    assert.equal(await getBalance(old.id), 7);
    assert.equal(await prisma.jobPosting.count({ where: { userId: old.id } }), 1);
    assert.equal(await prisma.user.count({ where: { email: old.email } }), 1);
  });

  test("e-mail NÃO verificado já cadastrado: recusa e não altera a conta existente", async () => {
    const { user: old } = await createTestUser();
    created.push(old.id);

    await assert.rejects(
      syncUserFromClerk(identity({ email: old.email, emailVerified: false })),
      (error: unknown) => error instanceof AppError && error.statusCode === 409 && error.code === "EMAIL_NOT_VERIFIED",
    );
    const after = await prisma.user.findUniqueOrThrow({ where: { id: old.id } });
    assert.equal(after.clerkId, old.clerkId);
  });

  test("e-mail novo não verificado: cria normalmente (não há conta a proteger)", async () => {
    const user = await syncUserFromClerk(identity({ emailVerified: false }));
    created.push(user.id);
    assert.ok(user.id);
  });

  test("requisições simultâneas da identidade nova religam uma vez, sem duplicar", async () => {
    const { user: old } = await createTestUser();
    created.push(old.id);
    await warmPool();

    const fresh = identity({ email: old.email });
    const results = await Promise.all(Array.from({ length: 5 }, () => syncUserFromClerk(fresh)));

    for (const user of results) assert.equal(user.id, old.id);
    assert.equal(await prisma.user.count({ where: { email: old.email } }), 1);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: old.id } })).clerkId, fresh.clerkId);
  });

  test("primeiro acesso simultâneo de identidade nova cria um único usuário", async () => {
    await warmPool();
    const data = identity();
    const results = await Promise.all(Array.from({ length: 5 }, () => syncUserFromClerk(data)));
    created.push(results[0]!.id);
    for (const user of results) assert.equal(user.id, results[0]!.id);
    assert.equal(await prisma.user.count({ where: { clerkId: data.clerkId } }), 1);
  });
});
