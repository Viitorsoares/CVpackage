/**
 * Textos da página de apresentação e das páginas públicas, num lugar só.
 * PREÇOS: espelham apps/api/src/modules/credits/credits.packages.ts (que é quem vale na compra).
 * Mudou lá, mude aqui.
 */

export const SUPPORT_EMAIL = "viitorgab.soares@gmail.com";

export const NAV_LINKS = [
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#beneficios", label: "Benefícios" },
  { href: "/#precos", label: "Preços" },
  { href: "/#perguntas", label: "Perguntas" },
] as const;

export const HERO = {
  title: "Um currículo sob medida para cada vaga, pronto para passar no ATS.",
  subtitle:
    "Preencha seu perfil uma vez, cole a descrição da vaga e a IA monta um currículo com o que você já fez, sem inventar nada. Você confere a compatibilidade, ajusta o que quiser e baixa em PDF ou DOCX.",
  cta: "Criar conta grátis",
  note: "Gerar, editar e avaliar é grátis. Você só paga quando baixar.",
};

export const STEPS = [
  {
    title: "Monte seu perfil",
    text: "Cadastre experiências, formação, cursos e idiomas, ou importe o currículo que você já tem em PDF ou DOCX.",
  },
  {
    title: "Cole a vaga",
    text: "Copie a descrição da vaga do site de empregos e cole no CVpackage.",
  },
  {
    title: "Gere e confira",
    text: "A IA monta o currículo para aquela vaga e mostra o quanto ele atende cada requisito. Edite o que quiser.",
  },
  {
    title: "Baixe e candidate-se",
    text: "Baixe em PDF ou DOCX, com texto real que os sistemas de recrutamento conseguem ler.",
  },
] as const;

export const BENEFITS = [
  {
    title: "Um currículo para cada vaga",
    text: "Título, resumo e experiências reorganizados para destacar o que aquela vaga pede, com as mesmas palavras dela.",
  },
  {
    title: "A IA não inventa nada",
    text: "Empresas, cargos, datas e formação vêm do seu perfil. A IA só escolhe, ordena e reescreve o que você já fez.",
  },
  {
    title: "Saiba o que falta",
    text: "Veja quais requisitos o currículo atende, quais atende em parte e quais faltam, com o trecho que comprova cada um.",
  },
  {
    title: "Formato que o ATS lê",
    text: "PDF e DOCX com texto de verdade, sem colunas nem tabelas que confundem os sistemas de triagem.",
  },
  {
    title: "Comece com o que já tem",
    text: "Importe seu currículo atual e revise o que encontramos antes de salvar. Nada do seu perfil é apagado.",
  },
  {
    title: "Pague só quando baixar",
    text: "Sem assinatura e sem mensalidade. Gere quantas versões quiser e use um crédito só no currículo que for baixar.",
  },
] as const;

export const FREE_PLAN = {
  name: "Grátis",
  price: "R$ 0",
  description: "Para montar e testar seus currículos.",
  features: [
    "Perfil completo e importação de currículo",
    "Geração com IA para cada vaga",
    "Avaliação de compatibilidade com a vaga",
    "Prévia e edição do currículo",
  ],
};

export const CREDIT_PLANS = [
  { credits: 100, priceCents: 1490, highlight: false },
  { credits: 400, priceCents: 3990, highlight: true },
] as const;

export const PLAN_FEATURES = [
  "1 crédito libera 1 currículo para baixar",
  "PDF e DOCX do mesmo currículo",
  "Baixar de novo não gasta outro crédito",
  "Créditos não expiram",
  "Pagamento por Pix, com confirmação automática",
];

export const FAQ = [
  {
    question: "A IA pode inventar experiências no meu currículo?",
    answer:
      "Não. Empresas, cargos, datas, formação, cursos e idiomas são copiados do seu perfil. A IA só escolhe o que é mais relevante para a vaga, organiza e reescreve as descrições com base no que você informou.",
  },
  {
    question: "O que é ATS e por que isso importa?",
    answer:
      "ATS é o sistema que muitas empresas usam para receber e filtrar currículos antes de alguém ler. Ele procura os termos da vaga e precisa conseguir ler o arquivo. O CVpackage usa as palavras da vaga quando o seu perfil comprova aquele requisito e gera arquivos com texto real, sem colunas nem tabelas.",
  },
  {
    question: "Quanto custa?",
    answer:
      "Gerar, editar e avaliar currículos é grátis. Para baixar, você usa 1 crédito por currículo, e baixar de novo o mesmo currículo não gasta outro. Os pacotes são de 100 créditos por R$ 14,90 ou 400 créditos por R$ 39,90, sem assinatura.",
  },
  {
    question: "Os créditos expiram? E se eu me arrepender?",
    answer:
      "Os créditos não expiram. Você pode desistir da compra em até 7 dias e receber o valor pago de volta, sem precisar justificar. Depois desse prazo, créditos não usados podem ser reembolsados proporcionalmente, mediante análise.",
  },
  {
    question: "O que acontece com os meus dados?",
    answer:
      "Seu nome, e-mail, telefone, cidade e links não são enviados à IA: só o conteúdo profissional. O currículo que você importa é lido e descartado, sem ficar guardado. Os pagamentos são processados pelo Mercado Pago.",
  },
  {
    question: "Por que o pagamento é só por Pix?",
    answer:
      "O Pix é rápido e sem taxa para você: o pagamento é confirmado automaticamente e os créditos entram no seu saldo assim que o Pix é aprovado.",
  },
] as const;

export const FINAL_CTA = {
  title: "Sua próxima candidatura pode começar agora.",
  text: "Crie sua conta, monte o perfil e gere o primeiro currículo para a vaga que você quer.",
  cta: "Criar conta grátis",
};
