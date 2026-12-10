# CVpackage

SaaS que gera currículos para ATS. O usuário preenche o perfil, cola a descrição da vaga e clica em "Gerar currículo". A IA monta o currículo a partir do perfil, que aparece em prévia com modo de edição e um indicador de compatibilidade calculado por código. Meta de negócio: R$ 2.000/mês líquidos.

Responda sempre em português do Brasil. Ambiente do usuário: Windows + PowerShell, pasta do projeto `C:\Users\User\Documents\Projetos\cvpackage`.

## Como trabalhamos
1. Para cada módulo novo, planeje primeiro (escopo, modelagem, decisões) e espere o "pode seguir".
2. Implemente, rode typecheck e testes, e só então dê o resultado como pronto.
3. Mudanças de banco: crie a migração e diga ao usuário o comando exato.
4. Mudanças de UI não são verificadas até alguém abrir o navegador: diga o que foi e o que não foi testado.

## Stack
- Monorepo npm workspaces: `apps/web` (Next.js 16 App Router, Turbopack, `proxy.ts`, Tailwind 4, Clerk v7) e `apps/api` (Express 5, Zod 4, Prisma 7 com `@prisma/adapter-pg`, `@clerk/express`, `@anthropic-ai/sdk`, tsx, TypeScript).
- PostgreSQL local no Windows (banco `cvpackage`).
- Comandos na raiz: `npm run dev:web`, `npm run dev:api`, `npm run prisma:migrate -w apps/api`, `npm run prisma:generate -w apps/api` (pare a API antes de gerar o cliente).
- Testes (`node:test`, arquivos `*.test.ts`): `npm run test:db -w apps/api` (cria/migra o banco `cvpackage_test`) e `npm test -w apps/api`. O banco de testes vem de `TEST_DATABASE_URL` ou do `DATABASE_URL` com sufixo `_test` (`src/test/setup.ts`); nunca use o banco real.
- Créditos manuais: `npm run credits:grant -w apps/api -- --email x@y.com --amount 10 --note "motivo"` (negativo remove; sem rota HTTP).
- Variáveis de ambiente: `apps/api/.env` e `apps/web/.env.local`. NUNCA leia, mostre, cole ou faça commit desses arquivos. `ANTHROPIC_API_KEY` só existe em `apps/api/.env`.

## Regras de arquitetura
- Autenticação com Clerk. A API valida o JWT (`clerkMiddleware` + `getAuth`) e responde 401 em JSON. A web obtém o token com `auth().getToken()` em Server Components e Server Actions.
- Server Actions são só ponte para a API (`runApi` em `lib/action-helpers.ts`). A validação fica apenas no Express (Zod) e devolve `fieldErrors` para os formulários.
- Isolamento por usuário: toda consulta filtra `{ id, userId }`, com `userId` vindo do token (`requireUser`, `res.locals.userId`). Nunca confie em userId vindo do cliente.
- Usuário do Clerk é sincronizado de forma preguiçosa (`getOrCreateCurrentUser`).
- Módulos da API: `apps/api/src/modules/{profile,jobs,resumes,users,credits}` com `schemas / repository / service / controller / routes`.

## Carteira de créditos (módulo credits)
- `CreditEntry` é o extrato (PURCHASE, USAGE, ADJUSTMENT, REFUND); nunca edite nem apague linhas, corrija com novo lançamento. Saldo = soma de `amount` (CHECK `amount <> 0`).
- `ResumeUnlock` com `resumeId` único: cada currículo (cada versão) é cobrado uma única vez. Editar não cobra; apagar não devolve.
- Toda operação de saldo roda em `prisma.$transaction` com `SELECT ... FOR UPDATE` na linha do usuário (`lockUser`). Não remova: o teste de concorrência quebra.
- Pacotes e preços ficam só em `credits.packages.ts` (servidor). A marca d'água "PRÉVIA" da web (azul `ink` a 12%) é só visual; o bloqueio real fica na exportação.

## Exportação PDF/DOCX
- API: `GET /api/resumes/:id/export?format=pdf|docx` → `exportResume` exige `ResumeUnlock` (402 `RESUME_LOCKED`), não cobra crédito e usa o último conteúdo SALVO.
- `resumes.export.pdf.ts` (pdfkit, Helvetica, A4, texto real; `pdfSafe` limita a WinAnsi), `resumes.export.docx.ts` (docx, Calibri, A4, bullets nativos, período por tabulação, sem tabelas), `resumes.export.format.ts` (rótulos pt/en, datas, nome do arquivo só ASCII). Os rótulos espelham `resume-preview.tsx` da web: mudou um, mude o outro.
- Web: `app/(app)/resumes/[id]/download/route.ts` repassa o arquivo da API com o token; botões "Baixar PDF/DOCX" no `resume-workspace.tsx`, desativados com edições não salvas.

## Geração do currículo (módulo resumes)
- Anthropic Messages API com saída estruturada (`messages.parse` + `zodOutputFormat(aiResumeSchema)`). Modelo em `RESUME_MODEL` (padrão `claude-haiku-5-5`). `MAX_OUTPUT_TOKENS = 16000` (tokens de raciocínio contam), timeout 180 s, `maxRetries` 1.
- Defesa contra prompt injection: vaga dentro de `<vaga>`, perfil dentro de `<perfil>`, tags removidas, saída validada com Zod e nunca executada.
- Só conteúdo profissional vai para a IA. Nome, e-mail, telefone, cidade e links NUNCA são enviados.
- Fidelidade (`assembleResume`): a IA só seleciona, ordena e reescreve. Empresa, cargo, datas, formação e idiomas vêm do perfil. IDs inválidos são descartados. Tecnologias e competências precisam existir no perfil.
- O título (`headline`) deve começar pelo título da vaga; título e resumo seguem o foco da vaga (front-end, back-end etc.), sem inventar experiência.
- O currículo é salvo como snapshot (`Resume.content` JSON). Cada geração cria uma versão nova. Currículos antigos não têm `languages` (o schema usa `default([])`).
- Limite técnico: 5 gerações por minuto por usuário (`burst-limit.ts`, em memória).

## Indicador de compatibilidade (sem IA)
- `resumes.compat.ts` (`computeCompat`) + `lib/tech-aliases.ts` (ALIASES, QUALIFIERS, CONCEPT_GROUPS, normalização) + `resumes.languages.ts` (idiomas com nível, comparação exata).
- Compara palavras, não sentido. Tecnologias exigem nome exato (Java ≠ JavaScript, Git ≠ GitHub). Requisitos com `alternatives` contam como atendidos por qualquer uma.
- Existem testes em scripts avulsos de sandbox que não estão no repositório. Ao mexer no indicador, crie testes de verdade (por exemplo com `node:test` ou vitest) cobrindo os casos já resolvidos: Comunicação, Trabalho em equipe, front-end/back-end, Next.js, "Análise e Desenvolvimento de Sistemas", idiomas por nível.

## Visual
- Cores: ink `#12264a` (azul-marinho), cobalt `#2a5bff`, paper `#f4f6fa`, line `#d8deea`, muted `#5b6b86`, pass `#0e9f6e`, danger `#c0362c`.
- Fontes: Bricolage Grotesque (títulos, `font-display`) e Figtree (texto).
- Logo: `apps/web/public/cvpackage-logo.png` (fundo transparente) usada por `components/logo.tsx` e como `app/icon.png`.
- A página inicial (`app/page.tsx` + `components/landing/*`) tem textos e preços em `components/landing/content.ts`. Os preços estão definidos em "Monetização".

## Monetização (decisão do dono do produto)
- Gerar, visualizar e editar é grátis. BAIXAR (PDF/DOCX) exige crédito. 1 crédito libera 1 currículo inteiro; baixar de novo o mesmo currículo não cobra outro.
- Sem cota por usuário, só proteções técnicas (limite por minuto e teto de gasto no provedor de IA).
- Pacotes (decididos em 2026-12-09): 100 créditos por R$ 14,90 e 400 créditos por R$ 39,90.
- Pagamento SOMENTE via Pix (sem cartão).

## Estado atual
Pronto: autenticação, perfil (experiências, formação, competências, idiomas com nível A1 a Nativo), vagas, geração com IA, prévia, edição, indicador de compatibilidade, logo, carteira de créditos (página `/credits`, saldo na barra lateral, liberação por currículo, marca d'água, concessão manual), exportação em PDF e DOCX.

ATENÇÃO: a página inicial (`components/landing/*`, `content.ts`) NÃO está no repositório; `app/page.tsx` tem 7 linhas. O usuário pediu para não recriá-la por enquanto.

Pendente, nesta ordem (só começar com o "pode seguir" do usuário):
1. Pagamentos (provedor, somente Pix): a compra confirmada vira lançamento PURCHASE via `addCredits`.

Ideias não autorizadas: botão "Reavaliar com IA" (avaliação semântica por requisito), distinguir formação concluída de em andamento, página "Meus currículos", testes em lote com vagas reais.

## Cuidados
- O usuário já expôs uma chave secreta do Clerk em conversa: ela deve ser rotacionada. Não repita esse erro.
- A IA não pode inventar fatos no currículo. Qualquer mudança no prompt precisa preservar isso.
