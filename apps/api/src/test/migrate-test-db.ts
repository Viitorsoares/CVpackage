/**
 * Aplica as migrações no banco de testes (cria o banco se ainda não existir).
 *   npm run test:db -w apps/api
 */
import "./setup.js";
import { spawnSync } from "node:child_process";

const result = spawnSync("npx prisma migrate deploy", {
  stdio: "inherit",
  shell: true,
  env: { ...process.env },
});

process.exit(result.status ?? 1);
