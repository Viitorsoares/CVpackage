import type { Metadata } from "next";
import Link from "next/link";
import { LEGAL_OWNER, LegalPage } from "@/components/landing/legal-page";

export const metadata: Metadata = { title: "Política de privacidade" };

/*
 * Descreve o que o sistema FAZ de verdade. Mudou a coleta, um fornecedor ou o que vai para a IA?
 * Atualize esta página e a data. Fontes: prisma/schema.prisma, resumes.ai.ts, resumes.review.ts,
 * profile.import*.ts, payments.provider.ts.
 */
export default function PrivacyPage() {
  return (
    <LegalPage title="Política de Privacidade" updatedAt="17/12/2026">
      <p>
        Esta Política explica quais dados pessoais o CVpackage coleta, para que os usa, com quem os compartilha e como
        você pode exercer seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, &quot;LGPD&quot;).
      </p>

      <h2>1. Quem é o responsável pelos seus dados</h2>
      <p>
        O CVpackage (cvpackage.com.br) é mantido por <strong>{LEGAL_OWNER}</strong>, pessoa física, que atua como
        controlador dos dados pessoais tratados na plataforma. Para qualquer assunto sobre privacidade, inclusive o
        exercício dos seus direitos, o canal de atendimento é a <Link href="/contato" className="font-medium text-cobalt hover:underline">página de Contato</Link>.
      </p>

      <h2>2. Quais dados coletamos</h2>
      <ul>
        <li>
          <strong>Dados da conta:</strong> nome, e-mail e foto de perfil, informados no cadastro ou recebidos do Google ou
          do GitHub quando você escolhe entrar por eles.
        </li>
        <li>
          <strong>Dados do seu currículo:</strong> o que você preenche em &quot;Meu currículo&quot;, como telefone, cidade,
          links (LinkedIn, GitHub, site), título profissional, resumo, experiências, formação, competências, idiomas,
          cursos e certificações.
        </li>
        <li>
          <strong>Vagas e currículos gerados:</strong> as descrições de vagas que você cadastra, os currículos gerados e
          editados e as avaliações de compatibilidade.
        </li>
        <li>
          <strong>Créditos e pagamentos:</strong> pacote comprado, valor, data, situação do pagamento, código Pix gerado e
          o extrato de créditos. Não recebemos nem guardamos dados bancários: o pagamento acontece no ambiente do Mercado
          Pago.
        </li>
        <li>
          <strong>Arquivo de currículo importado:</strong> quando você usa &quot;Importar currículo pronto&quot;, lemos o
          texto do arquivo para sugerir o preenchimento do seu perfil. O arquivo não é guardado; nada é salvo até você
          confirmar o que deseja adicionar.
        </li>
        <li>
          <strong>Dados técnicos:</strong> cookies necessários para manter você conectado e registros de erros do
          servidor, usados para manter o serviço funcionando e seguro.
        </li>
      </ul>

      <h2>3. Para que usamos seus dados</h2>
      <ul>
        <li>
          <strong>Prestar o serviço que você contratou</strong> (LGPD, art. 7º, V): criar e manter sua conta, montar e
          avaliar currículos, permitir a edição e a exportação em PDF e DOCX e controlar seus créditos.
        </li>
        <li>
          <strong>Processar pagamentos e cumprir obrigações legais</strong> (art. 7º, II e V): registrar compras, atender
          pedidos de reembolso e guardar os registros exigidos por lei.
        </li>
        <li>
          <strong>Segurança e prevenção de abusos</strong> (art. 7º, IX, legítimo interesse): limitar o uso automatizado,
          investigar falhas e proteger a plataforma e os usuários.
        </li>
        <li>
          <strong>Atendimento:</strong> responder às mensagens que você nos envia.
        </li>
      </ul>
      <p>Não vendemos seus dados e não os usamos para publicidade.</p>

      <h2>4. Uso de inteligência artificial</h2>
      <p>
        Para gerar e avaliar currículos, o CVpackage usa um serviço de inteligência artificial de terceiros (Anthropic).
        Enviamos a ele apenas o necessário:
      </p>
      <ul>
        <li>
          <strong>Ao gerar ou avaliar um currículo:</strong> a descrição da vaga e o conteúdo profissional do seu perfil
          (experiências, formação, competências, idiomas, cursos). Seu nome, e-mail, telefone, cidade e links{" "}
          <strong>não</strong> são enviados.
        </li>
        <li>
          <strong>Ao importar um currículo pronto:</strong> o texto do arquivo, depois de retirarmos automaticamente
          e-mails, telefones, links e CPF. Como o nome e a cidade não podem ser removidos com segurança de um texto livre,
          eles podem chegar ao serviço, que é instruído a ignorá-los.
        </li>
      </ul>
      <p>
        Pelos termos comerciais do fornecedor, os dados enviados pela API não são usados para treinar os modelos dele. A
        IA apenas organiza e reescreve as informações que você mesmo forneceu e pode cometer erros: revise sempre o
        currículo antes de usá-lo. Nenhuma decisão sobre você é tomada de forma automatizada pelo CVpackage; a avaliação de
        compatibilidade é só uma estimativa para orientar suas edições.
      </p>

      <h2>5. Com quem compartilhamos</h2>
      <p>Compartilhamos dados apenas com os fornecedores necessários para o funcionamento do serviço:</p>
      <ul>
        <li><strong>Clerk</strong> (Estados Unidos): cadastro, login e gerenciamento de sessão.</li>
        <li><strong>Google e GitHub</strong>: apenas se você escolher entrar com essas contas.</li>
        <li><strong>Anthropic</strong> (Estados Unidos): inteligência artificial, nos limites descritos no item 4.</li>
        <li><strong>Mercado Pago</strong> (Brasil): processamento do Pix; recebe seu e-mail e os dados da compra.</li>
        <li><strong>Railway</strong> (Estados Unidos): hospedagem dos servidores e do banco de dados.</li>
      </ul>
      <p>
        Também podemos fornecer dados quando houver obrigação legal ou ordem de autoridade competente.
      </p>

      <h2>6. Transferência internacional</h2>
      <p>
        Como alguns fornecedores ficam nos Estados Unidos, seus dados podem ser armazenados ou processados fora do Brasil.
        Essas transferências acontecem para executar o serviço que você contratou (LGPD, art. 33, IX), com fornecedores que
        oferecem garantias contratuais de proteção de dados.
      </p>

      <h2>7. Cookies</h2>
      <p>
        Usamos apenas cookies necessários para o login e a segurança da sua sessão. Não usamos cookies de publicidade nem
        ferramentas de rastreamento ou análise de navegação.
      </p>

      <h2>8. Por quanto tempo guardamos</h2>
      <p>
        Mantemos seus dados enquanto sua conta existir. Se você pedir a exclusão, apagamos a conta e os dados do perfil,
        vagas e currículos. Registros de pagamentos e do extrato de créditos podem ser mantidos pelo tempo necessário para
        cumprir obrigações legais e para a defesa em eventuais processos, e depois são eliminados.
      </p>

      <h2>9. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode, a qualquer momento:</p>
      <ul>
        <li>confirmar se tratamos seus dados e acessá-los;</li>
        <li>corrigir dados incompletos, inexatos ou desatualizados (a maior parte pode ser editada na própria plataforma);</li>
        <li>pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários ou tratados em desconformidade com a lei;</li>
        <li>pedir a portabilidade dos seus dados;</li>
        <li>pedir a exclusão da sua conta e dos seus dados;</li>
        <li>saber com quem compartilhamos seus dados;</li>
        <li>revogar consentimentos, quando o tratamento depender deles.</li>
      </ul>
      <p>
        Para exercer qualquer desses direitos, fale conosco pela <Link href="/contato" className="font-medium text-cobalt hover:underline">página de Contato</Link>, usando o e-mail da sua conta. Respondemos em
        até 15 dias. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>10. Segurança</h2>
      <p>
        Toda a comunicação com o CVpackage é criptografada (HTTPS). O banco de dados não fica acessível pela internet e o
        acesso administrativo é restrito. Senhas não são guardadas por nós: o login é feito pelo Clerk. Nenhum sistema é
        totalmente imune a falhas; se ocorrer um incidente de segurança que possa trazer risco a você, comunicaremos os
        afetados e a ANPD, conforme a lei.
      </p>

      <h2>11. Menores de idade</h2>
      <p>
        O CVpackage é destinado a maiores de 18 anos. Menores de 18 anos só podem usá-lo com autorização e acompanhamento
        dos pais ou responsáveis.
      </p>

      <h2>12. Alterações desta Política</h2>
      <p>
        Podemos atualizar esta Política para refletir mudanças no serviço ou na lei. A data da última atualização fica no
        topo da página. Mudanças relevantes serão comunicadas na plataforma ou por e-mail.
      </p>

      <h2>13. Contato</h2>
      <p>
        Dúvidas sobre esta Política ou sobre seus dados: <Link href="/contato" className="font-medium text-cobalt hover:underline">página de Contato</Link>. Veja também os{" "}
        <Link href="/termos" className="font-medium text-cobalt hover:underline">Termos de Uso</Link> e a{" "}
        <Link href="/reembolso" className="font-medium text-cobalt hover:underline">Política de Reembolso</Link>.
      </p>
    </LegalPage>
  );
}
