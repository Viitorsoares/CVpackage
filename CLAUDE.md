# CVpackage

SaaS que gera currículos para ATS. O usuário preenche o perfil, cola a descrição da vaga e clica em "Gerar currículo". A IA monta o currículo a partir do perfil, que aparece em prévia com modo de edição e uma avaliação de compatibilidade feita pela IA sob demanda. Meta de negócio: R$ 2.000/mês líquidos.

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
- Usuário do Clerk é sincronizado de forma preguiçosa (`getOrCreateCurrentUser` → `syncUserFromClerk`). Se o e-mail já existe com outra identidade do Clerk (troca dev → produção, conta recriada), o registro é RELIGADO ao novo `clerkId`, mantendo dados e créditos, mas só com e-mail VERIFICADO no Clerk (senão 409 `EMAIL_NOT_VERIFIED`). Primeiro acesso simultâneo tenta de novo após P2002 (o upsert do Prisma não é atômico).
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

## Pagamentos Pix (módulo payments, Mercado Pago)
- Env opcionais em `apps/api/.env`: `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `PUBLIC_API_URL` (sem token → 503 só na compra). Nos testes, `src/test/setup.ts` sobrescreve com valores falsos e o provedor é simulado (`setPixProviderForTests`, `test/fake-pix-provider.ts`).
- `POST /api/payments {packageId}` cria o Pix (30 min, `PIX_TTL_MS`) via REST `/v1/payments` (fetch, sem SDK), com nosso `Payment.id` como `external_reference` e `X-Idempotency-Key`. Reaproveita Pix pendente do mesmo pacote. Só o e-mail do usuário vai ao Mercado Pago.
- Confirmação: `GET /api/payments/:id` consulta o provedor enquanto PENDING (funciona em localhost) e o webhook público `POST /api/webhooks/mercadopago` (montado ANTES do Clerk, valida `x-signature` HMAC). Nos dois casos os dados vêm de uma consulta ao provedor, nunca do corpo do aviso.
- `applyProviderPayment`: trava o pagamento (`FOR UPDATE`), confere id, `external_reference` e valor, e lança PURCHASE uma única vez (`creditEntryId` único). Estorno após crédito só marca REFUNDED: remoção de créditos é manual (`credits:grant` negativo).
- Testes de concorrência precisam de `warmPool()` antes da disputa; sem isso passam mesmo sem a trava (verificado).

## Geração do currículo (módulo resumes)
- Anthropic Messages API com saída estruturada (`messages.parse` + `zodOutputFormat(aiResumeSchema)`). Modelo em `RESUME_MODEL` (padrão `claude-haiku-5-5`). `MAX_OUTPUT_TOKENS = 16000` (tokens de raciocínio contam), timeout 180 s, `maxRetries` 1.
- Defesa contra prompt injection: vaga dentro de `<vaga>`, perfil dentro de `<perfil>`, tags removidas, saída validada com Zod e nunca executada.
- Só conteúdo profissional vai para a IA. Nome, e-mail, telefone, cidade e links NUNCA são enviados.
- Fidelidade (`assembleResume`): a IA só seleciona, ordena e reescreve. Empresa, cargo, datas, formação e idiomas vêm do perfil. IDs inválidos são descartados. Tecnologias e competências precisam existir no perfil.
- O título (`headline`) deve começar pelo título da vaga; título e resumo seguem o foco da vaga (front-end, back-end etc.), sem inventar experiência.
- Cursos e certificados (`Achievement`, tipo COURSE/CERTIFICATE, título, descrição opcional, até 30 por perfil): TODOS entram no currículo (decisão do usuário). A IA devolve em `achievementIds` só os relacionados a requisitos da vaga (regra 14 do prompt), que vêm PRIMEIRO na ordem dela; os demais seguem na ordem do perfil. `assembleResume` copia título e descrição EXATOS do perfil e descarta ids inválidos ou repetidos (limite `MAX_RESUME_ACHIEVEMENTS` = 30). Seção "Cursos e certificações" entre Formação e Competências na prévia, no editor, no PDF e no DOCX. Não entram no indicador de compatibilidade (decisão do usuário).
- O currículo é salvo como snapshot (`Resume.content` JSON). Cada geração cria uma versão nova. Currículos antigos não têm `languages` nem `achievements` (o schema usa `default([])`).
- Limite técnico: 5 gerações por minuto por usuário (`burst-limit.ts`, em memória).

## Importar currículo pronto (profile.import*)
- Seção "Importar currículo pronto" no topo de "Meu currículo". PDF (com texto) ou DOCX, até 5 MB; .doc antigo e PDF escaneado têm mensagens próprias (sem OCR). Formato detectado pelos bytes, não pelo nome. Bibliotecas: `unpdf` e `mammoth`.
- `POST /api/profile/import` (bytes em `application/octet-stream`, limite 3/min) devolve um RASCUNHO; nada é salvo e o arquivo é descartado (decisão do usuário). A web envia por Server Action (`bodySizeLimit` 6mb no `next.config.ts`).
- Dados pessoais (decisão do usuário, opção "a"): `separateContacts` tira e-mail, telefone, links e CPF do texto ANTES da IA; telefone e links preenchem o perfil direto. Nome e cidade podem chegar à IA (não dá para removê-los com segurança), que é instruída a ignorá-los. Exceção aceita só nesta importação.
- A IA (`profile.import.ai.ts`, texto dentro de `<curriculo>`) só extrai, sem reescrever nem inventar. Nos testes use `setImportAiForTests`.
- `POST /api/profile/import/confirm`: valida cada item com os MESMOS schemas do cadastro manual e só ADICIONA, numa transação com `FOR UPDATE` no usuário. Campos do perfil só são preenchidos se estiverem vazios; repetidos (sem diferenciar maiúsculas) são ignorados; respeita o limite de 30 cursos/certificados.
- `lib/ai-parse.ts` (`parseWithAi`) concentra a chamada à Anthropic e o tratamento de erros (geração e importação).

## Indicador de compatibilidade por palavras (sem IA, fora da tela desde 2026-12-11)
- `resumes.compat.ts` (`computeCompat`) + `lib/tech-aliases.ts` (ALIASES, QUALIFIERS, CONCEPT_GROUPS, normalização) + `resumes.languages.ts` (idiomas com nível, comparação exata).
- Compara palavras, não sentido. Tecnologias exigem nome exato (Java ≠ JavaScript, Git ≠ GitHub). Requisitos com `alternatives` contam como atendidos por qualquer uma.
- Existem testes em scripts avulsos de sandbox que não estão no repositório. Ao mexer no indicador, crie testes de verdade (por exemplo com `node:test` ou vitest) cobrindo os casos já resolvidos: Comunicação, Trabalho em equipe, front-end/back-end, Next.js, "Análise e Desenvolvimento de Sistemas", idiomas por nível.

## Reavaliar com IA (resumes.review.ts)
- Botão "Avaliar/Reavaliar com IA" no painel de compatibilidade. `POST /api/resumes/:id/review`, grátis, limite de 3 a cada 5 minutos por usuário (decisões do usuário). Avalia o conteúdo SALVO contra os requisitos já guardados na geração (não cria requisitos) e NÃO altera o currículo.
- Para cada requisito: MET, PARTIAL ou NOT_MET, com trecho citado e motivo. `buildReviewItems` confere que o trecho existe no currículo (ignorando maiúsculas, acentos e espaços); sem trecho válido vira NOT_MET. Nota: atendido 1, parcial 0,5.
- O texto enviado (`resumeTextForReview`) não leva o contato. Só a última avaliação fica em `Resume.aiReview` (JSON, com tokens), com hash do conteúdo sem o contato: editar e salvar deixa a avaliação desatualizada (`stale`).
- Automática ao gerar (decisão do usuário em 2026-12-11): `generateResume` avalia logo após criar o currículo, para ele já abrir com a nota (não conta no limite 3/5 min; custo extra ~US$ 0,002 por geração). Se a avaliação falhar, o currículo é entregue sem ela (botão "Avaliar com IA"). O hash é calculado sobre o conteúdo normalizado pelo schema (senão o recém-gerado aparece como desatualizado). Nos testes da geração use `setResumeAiForTests`.
- Tela (decisão do usuário em 2026-12-11): o painel mostra SOMENTE a avaliação da IA. Sem avaliação, convida a avaliar; desatualizada, mostra a última avaliação com aviso. A comparação por palavras (`computeCompat`) continua sendo calculada e enviada pela API (`compat` no DTO), mas não aparece na tela. Nos testes use `setReviewAiForTests`.

## Visual
- Cores: ink `#12264a` (azul-marinho), cobalt `#2a5bff`, paper `#f4f6fa`, line `#d8deea`, muted `#5b6b86`, pass `#0e9f6e`, danger `#c0362c`.
- Fontes: Bricolage Grotesque (títulos, `font-display`) e Figtree (texto).
- Logo: `apps/web/public/cvpackage-logo.png` (fundo transparente) usada por `components/logo.tsx` e como `app/icon.png`.
## Site público (grupo de rotas `app/(site)`, sem login)
- `/` (apresentação: cabeçalho, abertura com demonstração em HTML, como funciona, benefícios, preços, 6 perguntas, chamada final, rodapé), `/reembolso`, `/contato`, `/termos` e `/privacidade` (estas duas em branco, "em elaboração", por decisão do usuário). Sem prova social por enquanto (decisão do usuário; nunca inventar depoimentos ou números).
- Textos, e-mail de suporte e PREÇOS em `components/landing/content.ts`; os preços espelham `credits.packages.ts` (mudou um, mude o outro). Componentes em `components/landing/*`.
- Reembolso (texto do usuário em 2026-12-13, página `/reembolso`): até 7 dias da compra, reembolso INTEGRAL sem justificativa, mesmo com créditos usados (art. 49 CDC); depois, reembolso proporcional dos créditos não usados, como benefício comercial, mediante análise. Resposta em até 5 dias. Devolução manual por Pix (`credits:grant` negativo + Pix no Mercado Pago). A seção de preços e a FAQ resumem essa regra: mudou um, mude os outros.
- Login e cadastro usam `fallbackRedirectUrl="/home"` (antes "/" redirecionava para o app; agora é a apresentação).

## Deploy (Railway, escolhido em 2026-12-13)
- Três serviços no mesmo projeto: Postgres, API e web, todos do mesmo repositório (raiz "/"). Configuração em `apps/api/railway.json` e `apps/web/railway.json` (no painel, "Config file path" de cada serviço aponta para o seu arquivo).
- API: build `prisma generate && tsc -p tsconfig.build.json` (sem testes no `dist`), migração automática no pre-deploy (`prisma migrate deploy`), start `node --env-file-if-exists=.env dist/server.js`, healthcheck `/health`. Manter UMA réplica (limites por minuto ficam em memória).
- Web: `next build` / `next start` (lê `PORT`). `API_URL` pode usar a rede privada (`http://<servico-api>.railway.internal:<PORT>`). Variáveis `NEXT_PUBLIC_*` entram no build: mudou, refaça o deploy.
- Domínio `cvpackage.com.br` (Registro.br, registrado em 2026-12-14) com DNS na Cloudflare (nuvem cinza, "DNS only", nos registros da Railway e do Clerk). Clerk de produção criado em 2026-12-14; chaves de produção só na Railway (local continua com as de desenvolvimento).
- Login social (decisão do usuário): Google e GitHub em produção com credenciais OAuth próprias; LinkedIn depois (o plano grátis do Clerk permite 3 conexões sociais).
- `WEB_ORIGIN` da API precisa ser exatamente a origem do site (com ou sem www), por causa do CORS e do `authorizedParties` do Clerk.

## Monetização (decisão do dono do produto)
- Gerar, visualizar e editar é grátis. BAIXAR (PDF/DOCX) exige crédito. 1 crédito libera 1 currículo inteiro; baixar de novo o mesmo currículo não cobra outro.
- Sem cota por usuário, só proteções técnicas (limite por minuto e teto de gasto no provedor de IA).
- Pacotes (decididos em 2026-12-09): 100 créditos por R$ 14,90 e 400 créditos por R$ 39,90.
- Pagamento SOMENTE via Pix (sem cartão).

## Estado atual
Pronto: autenticação, perfil (experiências, formação, competências, idiomas com nível A1 a Nativo, conquistas e certificados), vagas, geração com IA, prévia, edição, indicador de compatibilidade (por palavras e "Reavaliar com IA"), logo, carteira de créditos (página `/credits`, saldo na barra lateral, liberação por currículo, marca d'água, concessão manual), exportação em PDF e DOCX, importação de currículo pronto (PDF/DOCX) para o perfil, site público (apresentação, reembolso, contato; termos e privacidade em branco), pagamento via Pix (Mercado Pago, página `/credits/pix/[id]`), validado em 2026-12-10 com credenciais de produção e um Pix real (as credenciais de teste falharam com "Unauthorized use of live credentials"). A conta que recebe precisa de chave Pix cadastrada (erro 13253). Webhook ainda não testado com avisos reais (depende de `PUBLIC_API_URL` em produção).


Pendente: nenhum módulo da lista original. Próximos passos dependem do usuário (só começar com o "pode seguir").

Ideias não autorizadas: distinguir formação concluída de em andamento, página "Meus currículos", testes em lote com vagas reais.

## Cuidados
- O usuário já expôs uma chave secreta do Clerk em conversa: ela deve ser rotacionada. Não repita esse erro.
- A IA não pode inventar fatos no currículo. Qualquer mudança no prompt precisa preservar isso.
