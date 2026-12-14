import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { createFakePixProvider } from "../../test/fake-pix-provider.js";
import { createTestUser, deleteUsers } from "../../test/factories.js";
import { getBalance } from "../credits/credits.service.js";
import { setPixProviderForTests } from "./payments.provider.js";
import { createPixPayment } from "./payments.service.js";
import { verifyMercadoPagoSignature } from "./payments.webhook.js";

const SECRET = process.env.MP_WEBHOOK_SECRET ?? "";

function sign(dataId: string, requestId: string, ts = String(Date.now()), secret = SECRET) {
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  return `ts=${ts},v1=${createHmac("sha256", secret).update(manifest).digest("hex")}`;
}

describe("assinatura do webhook", () => {
  test("aceita assinatura correta", () => {
    assert.ok(
      verifyMercadoPagoSignature({ secret: SECRET, signatureHeader: sign("123", "req-1"), requestId: "req-1", dataId: "123" }),
    );
  });

  test("recusa segredo errado, id trocado, cabeçalho ausente ou malformado", () => {
    const base = { secret: SECRET, requestId: "req-1", dataId: "123" };
    assert.equal(verifyMercadoPagoSignature({ ...base, signatureHeader: sign("123", "req-1", undefined, "outro-segredo") }), false);
    assert.equal(verifyMercadoPagoSignature({ ...base, signatureHeader: sign("999", "req-1") }), false);
    assert.equal(verifyMercadoPagoSignature({ ...base, signatureHeader: undefined }), false);
    assert.equal(verifyMercadoPagoSignature({ ...base, signatureHeader: "lixo" }), false);
  });

  test("recusa aviso antigo (repetição)", () => {
    const old = String(Date.now() - 60 * 60_000);
    assert.equal(
      verifyMercadoPagoSignature({ secret: SECRET, signatureHeader: sign("123", "req-1", old), requestId: "req-1", dataId: "123" }),
      false,
    );
  });
});

describe("POST /api/webhooks/mercadopago", () => {
  const fake = createFakePixProvider();
  const created: string[] = [];
  let server: Server;
  let baseUrl = "";

  before(async () => {
    setPixProviderForTests(fake.provider);
    server = createApp().listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await deleteUsers(created);
    await prisma.$disconnect();
  });

  function post(dataId: string, signature: string | null, requestId = "req-" + dataId) {
    return fetch(`${baseUrl}/api/webhooks/mercadopago?data.id=${dataId}&type=payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-request-id": requestId,
        ...(signature ? { "x-signature": signature } : {}),
      },
      body: JSON.stringify({ action: "payment.updated", type: "payment", data: { id: dataId } }),
    });
  }

  test("aviso assinado de pagamento aprovado credita (uma vez, mesmo repetido)", async () => {
    const { user } = await createTestUser();
    created.push(user.id);
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved");

    const id = payment.providerPaymentId;
    const first = await post(id, sign(id, `req-${id}`));
    assert.equal(first.status, 200);
    const again = await post(id, sign(id, `req-${id}`));
    assert.equal(again.status, 200);

    assert.equal(await getBalance(user.id), 100);
    const stored = await prisma.payment.findUnique({ where: { id: payment.id } });
    assert.equal(stored?.status, "APPROVED");
  });

  test("assinatura inválida: 401 e nada muda", async () => {
    const { user } = await createTestUser();
    created.push(user.id);
    const payment = await createPixPayment(user.id, "pack-100");
    fake.setStatus(payment.providerPaymentId, "approved");

    const id = payment.providerPaymentId;
    assert.equal((await post(id, null)).status, 401);
    assert.equal((await post(id, sign(id, `req-${id}`, undefined, "segredo-errado"))).status, 401);
    assert.equal(await getBalance(user.id), 0);
  });

  test("pagamento desconhecido: 200 (para o provedor não repetir) e nada muda", async () => {
    const response = await post("424242", sign("424242", "req-424242"));
    assert.equal(response.status, 200);
  });

  test("o webhook não exige login do Clerk", async () => {
    const response = await post("1", sign("1", "req-1"));
    assert.notEqual(response.status, 401);
  });
});
