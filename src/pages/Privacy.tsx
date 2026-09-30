import { Link } from "react-router-dom";
import { BRAND, LEGAL } from "../lib/brand";
import { LegalLayout } from "../components/layout/LegalLayout";

export default function Privacy() {
  return (
    <LegalLayout title="Política de Privacidade">
      <section>
        <p>
          Esta Política explica como {LEGAL.companyName}
          {LEGAL.document && ` (CNPJ ${LEGAL.document})`}, responsável pelo {BRAND.name}, trata dados pessoais,
          de acordo com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, "LGPD") e o Marco Civil da Internet (Lei nº 12.965/2014).
        </p>
      </section>

      <section>
        <h2>1. Nosso papel no tratamento</h2>
        <ul>
          <li><strong>Controlador:</strong> dos dados de quem cria conta e usa o sistema (donos e equipe dos Estabelecimentos) e dos visitantes do nosso site.</li>
          <li><strong>Operador:</strong> dos dados dos clientes dos Estabelecimentos, como quem agenda pela página pública. Nesse caso, o controlador é o Estabelecimento, e os pedidos sobre esses dados devem ser feitos a ele. Nós o auxiliamos a responder.</li>
        </ul>
      </section>

      <section>
        <h2>2. Dados que tratamos</h2>
        <ul>
          <li><strong>Conta:</strong> nome, e-mail, telefone e senha, que guardamos apenas de forma criptografada (hash).</li>
          <li><strong>Negócio:</strong> nome, segmento, endereço, telefone e, para cobrança, CPF ou CNPJ.</li>
          <li><strong>Uso e segurança:</strong> endereço IP, data e hora de acesso, navegador, páginas e ações realizadas no sistema, incluindo registros de auditoria.</li>
          <li><strong>Agendamentos:</strong> nome e WhatsApp de quem agenda, serviços escolhidos, horários e observações.</li>
          <li><strong>WhatsApp:</strong> número, nome de perfil e conteúdo das mensagens trocadas com o atendimento automático, quando esse recurso estiver ativo.</li>
          <li><strong>Pagamentos:</strong> valores, status e datas das cobranças. Dados de cartão são coletados e processados diretamente pelo Mercado Pago. Nós não os armazenamos.</li>
        </ul>
      </section>

      <section>
        <h2>3. Para que usamos e com qual base legal</h2>
        <ul>
          <li>Criar e manter sua conta, prestar o serviço e dar suporte: <strong>execução de contrato</strong> (art. 7º, V).</li>
          <li>Cobrar os planos e emitir documentos fiscais: <strong>execução de contrato</strong> e <strong>cumprimento de obrigação legal</strong> (art. 7º, II e V).</li>
          <li>Guardar registros de acesso por 6 meses: <strong>obrigação legal</strong> prevista no art. 15 do Marco Civil da Internet.</li>
          <li>Proteger contas, detectar fraudes e acessos indevidos: <strong>legítimo interesse</strong> (art. 7º, IX) e <strong>prevenção à fraude</strong> (art. 11, II, g, quando aplicável).</li>
          <li>Enviar e-mails de confirmação, códigos de acesso e avisos de cobrança: <strong>execução de contrato</strong>.</li>
          <li>Enviar novidades e comunicações de marketing: <strong>consentimento</strong>, que pode ser retirado a qualquer momento.</li>
        </ul>
      </section>

      <section>
        <h2>4. Com quem compartilhamos</h2>
        <p>Compartilhamos dados apenas com fornecedores necessários para o funcionamento do serviço:</p>
        <ul>
          <li><strong>Amazon Web Services (AWS):</strong> hospedagem da plataforma, banco de dados e envio de e-mails.</li>
          <li><strong>Mercado Pago:</strong> processamento de pagamentos e cobranças.</li>
          <li><strong>Meta (WhatsApp Business):</strong> envio e recebimento de mensagens, quando o recurso estiver ativo.</li>
          <li><strong>Provedores de inteligência artificial</strong> (como Groq e Hugging Face): o conteúdo das mensagens recebidas pelo WhatsApp é enviado para gerar a resposta automática. Não enviamos senha nem dados de pagamento.</li>
          <li><strong>Google Fonts:</strong> carregamento das fontes do site, que recebe o endereço IP do visitante.</li>
          <li><strong>Autoridades públicas:</strong> quando houver ordem judicial ou obrigação legal.</li>
        </ul>
        <p>Não vendemos dados pessoais.</p>
      </section>

      <section>
        <h2>5. Transferência internacional</h2>
        <p>
          Alguns fornecedores armazenam ou processam dados fora do Brasil, principalmente nos Estados Unidos. Nesses casos, a transferência
          ocorre com base no art. 33 da LGPD, com fornecedores que adotam padrões de segurança e cláusulas contratuais de proteção de dados.
        </p>
      </section>

      <section>
        <h2>6. Por quanto tempo guardamos</h2>
        <ul>
          <li>Dados da conta e do negócio: enquanto a conta estiver ativa e por até 30 dias após o encerramento.</li>
          <li>Registros de acesso (IP, data e hora): 6 meses, conforme o Marco Civil da Internet.</li>
          <li>Registros de auditoria de segurança: até 5 anos, para defesa em processos e investigação de incidentes.</li>
          <li>Dados de cobrança e fiscais: pelo prazo exigido pela legislação tributária, em geral 5 anos.</li>
        </ul>
        <p>Após esses prazos, os dados são excluídos ou anonimizados.</p>
      </section>

      <section>
        <h2>7. Segurança</h2>
        <p>
          Adotamos medidas técnicas e administrativas para proteger os dados, como senhas armazenadas com hash, verificação em duas etapas,
          criptografia de chaves de integração, controle de acesso por perfil, separação dos dados de cada Estabelecimento, registros de auditoria,
          monitoramento de tentativas de acesso indevido e cópias de segurança diárias. Em caso de incidente de segurança que possa gerar
          risco relevante, comunicaremos os titulares afetados e a Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </section>

      <section>
        <h2>8. Seus direitos</h2>
        <p>Nos termos do art. 18 da LGPD, você pode pedir, a qualquer momento:</p>
        <ul>
          <li>confirmação de que tratamos seus dados e acesso a eles;</li>
          <li>correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desconformidade com a lei;</li>
          <li>portabilidade dos dados a outro fornecedor;</li>
          <li>informação sobre com quem compartilhamos seus dados;</li>
          <li>revogação do consentimento, quando essa for a base legal.</li>
        </ul>
        <p>
          Para exercer esses direitos, escreva para {LEGAL.privacyEmail}. Responderemos em até 15 dias. Se você é cliente de um Estabelecimento,
          procure diretamente o Estabelecimento. Também é possível apresentar reclamação à ANPD.
        </p>
      </section>

      <section>
        <h2>9. Armazenamento no navegador</h2>
        <p>
          Usamos o armazenamento local do navegador para manter você conectado e lembrar preferências, como os dados de contato usados
          em agendamentos anteriores. Não usamos cookies de publicidade. Se passarmos a usar ferramentas de análise ou publicidade,
          esta Política será atualizada e, quando necessário, pediremos seu consentimento.
        </p>
      </section>

      <section>
        <h2>10. Encarregado de dados</h2>
        <p>
          Nosso encarregado pelo tratamento de dados pessoais é {LEGAL.dpoName}, que pode ser contatado pelo e-mail {LEGAL.privacyEmail}.
        </p>
      </section>

      <section>
        <h2>11. Alterações</h2>
        <p>
          Esta Política pode ser atualizada. A versão vigente estará sempre nesta página, e mudanças relevantes serão comunicadas por e-mail
          ou dentro da plataforma. Veja também os <Link to="/termos" className="text-ink underline underline-offset-2">Termos de Uso</Link>.
        </p>
      </section>
    </LegalLayout>
  );
}
