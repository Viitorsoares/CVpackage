import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_OWNER, LegalPage, SupportEmail } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Termos de uso" };

/*
 * Preços e regras de créditos espelham credits.packages.ts e a página /reembolso: mudou um, mude os outros.
 */
export default function TermsPage() {
  const link = "font-medium text-cobalt hover:underline";

  return (
    <LegalPage title="Termos de Uso" updatedAt="17/12/2026">
      <p>
        Estes Termos regulam o uso do CVpackage (cvpackage.com.br), mantido por <strong>{LEGAL_OWNER}</strong>, pessoa
        física. Ao criar uma conta ou usar a plataforma, você declara que leu e concorda com estes Termos, com a{" "}
        <Link href="/privacidade" className={link}>Política de Privacidade</Link> e com a{" "}
        <Link href="/reembolso" className={link}>Política de Reembolso</Link>. Se não concordar, não utilize o serviço.
      </p>

      <h2>1. O que é o CVpackage</h2>
      <p>
        O CVpackage é uma plataforma que usa inteligência artificial para montar currículos adaptados a vagas de emprego e
        legíveis por sistemas de recrutamento (ATS). Você preenche seu perfil, informa a descrição da vaga e a plataforma
        organiza e reescreve as suas informações de acordo com o que a vaga pede.
      </p>
      <ul>
        <li><strong>Gratuito:</strong> criar a conta, preencher o perfil, gerar, visualizar, editar e avaliar currículos.</li>
        <li><strong>Pago:</strong> liberar a exportação de um currículo em PDF e DOCX, usando créditos.</li>
      </ul>

      <h2>2. Sua conta</h2>
      <ul>
        <li>O CVpackage é destinado a maiores de 18 anos. Menores só podem usá-lo com autorização dos pais ou responsáveis.</li>
        <li>Você é responsável por manter o acesso à sua conta seguro e por tudo o que for feito com ela.</li>
        <li>Cada conta é pessoal e intransferível.</li>
      </ul>

      <h2>3. Suas informações e o papel da IA</h2>
      <ul>
        <li>
          Você é o único responsável pela veracidade das informações do seu perfil. Não inclua dados falsos nem
          informações de terceiros sem autorização.
        </li>
        <li>
          A IA foi configurada para apenas selecionar, organizar e reescrever o que você informou, sem inventar
          experiências, cargos, datas ou formações. Mesmo assim, ela pode errar: <strong>revise sempre o currículo</strong>{" "}
          antes de enviá-lo a qualquer empresa.
        </li>
        <li>
          A avaliação de compatibilidade é uma estimativa feita por IA para orientar suas edições. Ela não representa a
          opinião de nenhuma empresa nem o resultado de um processo seletivo.
        </li>
        <li>
          O CVpackage <strong>não garante</strong> entrevistas, contratação ou aprovação em sistemas ATS, que dependem de
          fatores fora do nosso controle.
        </li>
      </ul>

      <h2>4. Créditos e pagamentos</h2>
      <ul>
        <li>Os créditos são vendidos em pacotes: 100 créditos por R$ 14,90 e 400 créditos por R$ 39,90.</li>
        <li>O pagamento é feito exclusivamente por Pix, processado pelo Mercado Pago.</li>
        <li>
          Cada currículo (cada versão gerada) consome 1 crédito para liberar a exportação. Depois de liberado, você pode
          editar e baixar aquele currículo novamente sem novo consumo. Uma nova versão gerada é um novo currículo.
        </li>
        <li>Os créditos não têm prazo de validade, são pessoais e não podem ser transferidos nem trocados por dinheiro, exceto nos casos de reembolso.</li>
        <li>Os preços podem mudar, mas a mudança não afeta os créditos que você já comprou.</li>
      </ul>

      <h2>5. Cancelamento e reembolso</h2>
      <p>
        Você pode desistir da compra em até 7 dias e receber o valor integral, mesmo que já tenha usado créditos. Depois
        desse prazo, podemos reembolsar proporcionalmente os créditos não usados. As condições completas estão na{" "}
        <Link href="/reembolso" className={link}>Política de Reembolso</Link>.
      </p>

      <h2>6. Uso permitido</h2>
      <p>Ao usar o CVpackage, você se compromete a não:</p>
      <ul>
        <li>usar robôs, scripts ou qualquer automação para acessar ou explorar a plataforma;</li>
        <li>tentar burlar os limites de uso, a cobrança de créditos ou as medidas de segurança;</li>
        <li>inserir conteúdo ilegal, ofensivo ou instruções destinadas a manipular a inteligência artificial;</li>
        <li>usar a plataforma para criar currículos com informações falsas ou em nome de outras pessoas sem autorização;</li>
        <li>copiar, revender ou reproduzir o serviço ou o software do CVpackage.</li>
      </ul>
      <p>
        Para manter o serviço estável, existem limites técnicos de uso (por exemplo, um número máximo de gerações e de
        avaliações em um curto intervalo de tempo).
      </p>

      <h2>7. Propriedade intelectual</h2>
      <ul>
        <li>
          As informações que você cadastra e os currículos gerados a partir delas são seus. Você pode usá-los livremente.
        </li>
        <li>
          Você nos autoriza a processar esse conteúdo apenas para prestar o serviço, conforme a{" "}
          <Link href="/privacidade" className={link}>Política de Privacidade</Link>.
        </li>
        <li>A marca, o site, o software e os modelos visuais do CVpackage pertencem ao seu mantenedor.</li>
      </ul>

      <h2>8. Disponibilidade do serviço</h2>
      <p>
        Trabalhamos para manter o CVpackage sempre disponível, mas podem ocorrer interrupções por manutenção, falhas de
        fornecedores (como os serviços de IA e de pagamento) ou motivos de força maior. Podemos alterar, incluir ou retirar
        funcionalidades para melhorar o serviço.
      </p>

      <h2>9. Responsabilidade</h2>
      <p>
        O CVpackage responde pelos serviços prestados nos termos do Código de Defesa do Consumidor. Não respondemos por
        decisões tomadas por empresas ou recrutadores, nem por informações incorretas fornecidas pelo próprio usuário ou
        mantidas no currículo sem a revisão recomendada. Nada nestes Termos limita os direitos garantidos a você pela
        legislação.
      </p>

      <h2>10. Suspensão e encerramento</h2>
      <ul>
        <li>Você pode pedir o encerramento da sua conta a qualquer momento, pelo e-mail de suporte.</li>
        <li>
          Podemos suspender ou encerrar contas que violem estes Termos, com aviso prévio sempre que possível. Créditos
          comprados e não usados em contas encerradas por nossa iniciativa sem violação dos Termos serão reembolsados.
        </li>
      </ul>

      <h2>11. Alterações destes Termos</h2>
      <p>
        Podemos atualizar estes Termos. A data da última atualização fica no topo da página e mudanças relevantes serão
        comunicadas na plataforma ou por e-mail. Continuar usando o serviço depois da mudança significa concordar com a nova
        versão.
      </p>

      <h2>12. Lei aplicável e foro</h2>
      <p>
        Estes Termos seguem a legislação brasileira. Eventuais conflitos serão resolvidos no foro do domicílio do
        consumidor.
      </p>

      <h2>13. Contato</h2>
      <p>
        Dúvidas, sugestões ou reclamações: <SupportEmail />.
      </p>
    </LegalPage>
  );
}
