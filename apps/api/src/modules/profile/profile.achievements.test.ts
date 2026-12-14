import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { ZodError } from "zod";
import { AppError } from "../../lib/app-error.js";
import { prisma } from "../../lib/prisma.js";
import { createTestUser, deleteUsers } from "../../test/factories.js";
import { achievementSchema, MAX_ACHIEVEMENTS } from "./profile.schemas.js";
import {
  createAchievement,
  deleteAchievement,
  getFullProfile,
  updateAchievement,
} from "./profile.service.js";

const created: string[] = [];

after(async () => {
  await deleteUsers(created);
  await prisma.$disconnect();
});

async function newUser() {
  const { user } = await createTestUser();
  created.push(user.id);
  return user.id;
}

const isAppError = (code: string, status: number) => (error: unknown) => {
  assert.ok(error instanceof AppError, `esperava AppError, veio ${String(error)}`);
  assert.equal(error.code, code);
  assert.equal(error.statusCode, status);
  return true;
};

const fieldsWithError = (input: unknown) => {
  const result = achievementSchema.safeParse(input);
  assert.ok(!result.success, "deveria ser inválido");
  assert.ok(result.error instanceof ZodError);
  return result.error.issues.map((issue) => issue.path.join("."));
};

describe("validação de cursos e certificados", () => {
  test("aceita curso ou certificado, com descrição opcional (vazia vira nula)", () => {
    assert.deepEqual(achievementSchema.parse({ type: "CERTIFICATE", title: "  AWS Certified  ", description: "" }), {
      type: "CERTIFICATE",
      title: "AWS Certified",
      description: null,
    });
    assert.equal(
      achievementSchema.parse({ type: "COURSE", title: "PostgreSQL", description: "Índices e consultas." }).description,
      "Índices e consultas.",
    );
  });

  test("recusa tipo inválido, título vazio e textos longos demais", () => {
    assert.deepEqual(fieldsWithError({ type: "BADGE", title: "X" }), ["type"]);
    assert.deepEqual(fieldsWithError({ type: "COURSE", title: "   " }), ["title"]);
    assert.deepEqual(fieldsWithError({ type: "COURSE", title: "x".repeat(161) }), ["title"]);
    assert.deepEqual(fieldsWithError({ type: "COURSE", title: "X", description: "x".repeat(1001) }), ["description"]);
  });
});

describe("cursos e certificados no perfil", () => {
  test("cadastrar, editar e remover; aparecem no perfil completo", async () => {
    const userId = await newUser();
    const item = await createAchievement(userId, { type: "COURSE", title: "PostgreSQL", description: null });

    const updated = await updateAchievement(userId, item.id, {
      type: "CERTIFICATE",
      title: "PostgreSQL Certified",
      description: "Prova oficial.",
    });
    assert.equal(updated.type, "CERTIFICATE");
    assert.equal(updated.title, "PostgreSQL Certified");

    const profile = await getFullProfile(userId);
    assert.deepEqual(
      profile.achievements.map((entry) => entry.title),
      ["PostgreSQL Certified"],
    );

    await deleteAchievement(userId, item.id);
    assert.equal((await getFullProfile(userId)).achievements.length, 0);
  });

  test("um usuário não edita nem remove a conquista de outro (404)", async () => {
    const owner = await newUser();
    const intruder = await newUser();
    const item = await createAchievement(owner, { type: "COURSE", title: "Do dono", description: null });

    await assert.rejects(
      updateAchievement(intruder, item.id, { type: "COURSE", title: "Invadido", description: null }),
      isAppError("NOT_FOUND", 404),
    );
    await assert.rejects(deleteAchievement(intruder, item.id), isAppError("NOT_FOUND", 404));

    const still = await prisma.achievement.findUnique({ where: { id: item.id } });
    assert.equal(still?.title, "Do dono");
  });

  test(`limite de ${MAX_ACHIEVEMENTS} por perfil`, async () => {
    const userId = await newUser();
    await prisma.achievement.createMany({
      data: Array.from({ length: MAX_ACHIEVEMENTS }, (_, i) => ({ userId, type: "COURSE" as const, title: `Curso ${i}` })),
    });
    await assert.rejects(
      createAchievement(userId, { type: "COURSE", title: "Mais um", description: null }),
      isAppError("ACHIEVEMENT_LIMIT", 422),
    );
  });
});
