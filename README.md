# CVpackage

Monorepo (npm workspaces): `apps/web` (Next.js) e `apps/api` (Express + Prisma).

## Rodar localmente

```bash
# 1. PostgreSQL local
docker run --name cvpackage-db -e POSTGRES_USER=cvpackage -e POSTGRES_PASSWORD=cvpackage \
  -e POSTGRES_DB=cvpackage -p 5432:5432 -d postgres:17

# 2. Dependências
npm install

# 3. Variáveis de ambiente (preencha as chaves do Clerk)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 4. Banco: migration + client do Prisma
npm run prisma:migrate -w apps/api -- --name init
npm run prisma:generate -w apps/api

# 5. Em dois terminais
npm run dev:api   # http://localhost:4000
npm run dev:web   # http://localhost:3000
```

Verificação de tipos: `npm run typecheck`.





- modulo de "perfil" esta como server action.