/**
 * Pré-carregado nos testes (`--import`), ANTES de qualquer módulo do app:
 * troca DATABASE_URL pelo banco de testes, para nunca tocar nos dados reais.
 *
 * Usa TEST_DATABASE_URL se existir; senão, o mesmo servidor/usuário de DATABASE_URL
 * com o nome do banco trocado para "<nome>_test" (ex.: cvpackage → cvpackage_test).
 */
function resolveTestUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;

  const base = process.env.DATABASE_URL;
  if (!base) {
    console.error("Defina DATABASE_URL (ou TEST_DATABASE_URL) em apps/api/.env.");
    process.exit(1);
  }
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/^\//, "")}_test`;
  return url.toString();
}

const testUrl = resolveTestUrl();
const dbName = new URL(testUrl).pathname.replace(/^\//, "");

if (!/test/i.test(dbName)) {
  console.error(`Por segurança, o banco de testes precisa ter "test" no nome (recebido: "${dbName}").`);
  process.exit(1);
}

process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = "test";
// Nos testes, o Mercado Pago é simulado: nunca usa as credenciais reais do .env.
process.env.MP_ACCESS_TOKEN = "TEST-token-falso-dos-testes";
process.env.MP_WEBHOOK_SECRET = "segredo-de-webhook-dos-testes";
delete process.env.PUBLIC_API_URL;
