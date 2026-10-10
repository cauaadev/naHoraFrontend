import { Link } from "react-router-dom";
import { BRAND, LEGAL } from "../lib/brand";
import { LegalLayout } from "../components/layout/LegalLayout";

export default function Terms() {
  return (
    <LegalLayout title="Termos de Uso">
      <section>
        <p>
          Estes Termos regulam o uso do {BRAND.name}, plataforma de agenda online e gestão para negócios que atendem com horário marcado,
          oferecida por {LEGAL.companyName}
          {LEGAL.document && `, inscrita no CNPJ ${LEGAL.document}`}
          {LEGAL.address && `, com sede em ${LEGAL.address}`} ("{BRAND.name}", "nós").
          Ao criar uma conta ou usar a plataforma, você declara que leu e concorda com estes Termos e com a{" "}
          <Link to="/privacidade" className="text-ink underline underline-offset-2">Política de Privacidade</Link>.
        </p>
      </section>

      <section>
        <h2>1. O serviço</h2>
        <p>
          O {BRAND.name} permite que estabelecimentos ("Estabelecimento", "você") gerenciem agenda, equipe, serviços, clientes e planos
          mensais, disponibilizem uma página pública de agendamento e acompanhem indicadores do negócio. Funcionalidades podem ser
          adicionadas, alteradas ou removidas para melhorar o serviço, sempre preservando o essencial do plano contratado.
        </p>
      </section>

      <section>
        <h2>2. Cadastro e conta</h2>
        <ul>
          <li>Para criar uma conta, você deve ter pelo menos 18 anos e informar dados verdadeiros e atualizados.</li>
          <li>Você é responsável por manter suas credenciais em sigilo e por todas as ações realizadas com a sua conta e com as contas da sua equipe.</li>
          <li>Recomendamos ativar a verificação em duas etapas quando disponível e avisar imediatamente sobre qualquer uso não autorizado.</li>
          <li>O dono da conta define quem da equipe tem acesso e quais permissões cada pessoa possui.</li>
        </ul>
      </section>

      <section>
        <h2>3. Período de teste, planos e pagamento</h2>
        <ul>
          <li>Novas contas têm um período de teste gratuito de 14 dias, sem necessidade de cartão de crédito.</li>
          <li>Após o teste, o uso de recursos pagos depende da contratação de um plano. Os valores e limites de cada plano estão na página de preços e nas configurações da conta.</li>
          <li>A cobrança é mensal, recorrente e antecipada, processada por instituição de pagamento parceira (Stripe), por cartão de crédito, Pix ou boleto.</li>
          <li>Em caso de atraso, recursos como o agendamento online podem ser suspensos até a regularização. Seus dados continuam guardados.</li>
          <li>Você pode cancelar a qualquer momento, sem multa. O cancelamento vale ao fim do período já pago, sem reembolso proporcional do mês em curso, salvo quando exigido por lei.</li>
          <li>Reajustes de preço serão comunicados com pelo menos 30 dias de antecedência.</li>
        </ul>
      </section>

      <section>
        <h2>4. Uso aceitável</h2>
        <p>Você concorda em não:</p>
        <ul>
          <li>enviar mensagens não solicitadas em massa (spam) ou usar a plataforma para fins ilícitos;</li>
          <li>cadastrar dados de terceiros sem base legal para isso;</li>
          <li>tentar acessar áreas, contas ou dados de outros Estabelecimentos;</li>
          <li>fazer engenharia reversa, sobrecarregar ou interferir no funcionamento da plataforma;</li>
          <li>revender ou sublicenciar o acesso sem autorização por escrito.</li>
        </ul>
      </section>

      <section>
        <h2>5. Dados dos seus clientes</h2>
        <p>
          Em relação aos dados dos clientes que você cadastra ou que agendam pela sua página, <strong>o Estabelecimento é o controlador</strong>{" "}
          e o {BRAND.name} atua como <strong>operador</strong>, nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Isso significa que
          cabe a você garantir uma base legal para o tratamento, informar seus clientes e atender aos pedidos deles. Nós tratamos esses dados apenas
          para prestar o serviço, conforme suas instruções e a{" "}
          <Link to="/privacidade" className="text-ink underline underline-offset-2">Política de Privacidade</Link>.
        </p>
      </section>

      <section>
        <h2>6. Disponibilidade e suporte</h2>
        <p>
          Trabalhamos para manter a plataforma disponível e segura, mas não garantimos funcionamento ininterrupto. Poderão ocorrer
          manutenções programadas, que avisaremos sempre que possível, e indisponibilidades causadas por terceiros, como provedores
          de nuvem, de pagamento ou de mensagens. O suporte é prestado pelos canais informados na plataforma.
        </p>
      </section>

      <section>
        <h2>7. Propriedade intelectual</h2>
        <p>
          O software, a marca e os materiais do {BRAND.name} pertencem a {LEGAL.companyName}. Estes Termos concedem apenas uma licença
          de uso, pessoal, não exclusiva e intransferível, enquanto a conta estiver ativa. Os dados que você cadastra continuam sendo seus.
        </p>
      </section>

      <section>
        <h2>8. Limitação de responsabilidade</h2>
        <p>
          Na extensão permitida por lei, o {BRAND.name} não se responsabiliza por lucros cessantes, perda de clientes ou danos indiretos
          decorrentes do uso ou da impossibilidade de uso da plataforma, nem por informações incorretas inseridas pelos usuários.
          A responsabilidade total fica limitada ao valor pago pelo Estabelecimento nos 12 meses anteriores ao evento.
        </p>
      </section>

      <section>
        <h2>9. Suspensão e encerramento</h2>
        <p>
          Podemos suspender ou encerrar contas que violem estes Termos ou a legislação. Após o encerramento, seus dados podem ser solicitados
          por até 30 dias e, depois disso, serão excluídos ou anonimizados, exceto quando a lei exigir sua guarda.
        </p>
      </section>

      <section>
        <h2>10. Alterações destes Termos</h2>
        <p>
          Podemos atualizar estes Termos. Mudanças relevantes serão comunicadas por e-mail ou dentro da plataforma com antecedência razoável.
          O uso continuado após a vigência da nova versão representa concordância com ela.
        </p>
      </section>

      <section>
        <h2>11. Lei aplicável e foro</h2>
        <p>
          Estes Termos são regidos pelas leis brasileiras.{" "}
          {LEGAL.forum
            ? `Fica eleito o foro da comarca de ${LEGAL.forum}, salvo quando a legislação assegurar ao usuário o foro do seu domicílio.`
            : "Fica eleito o foro do domicílio do usuário."}
        </p>
      </section>

      <section>
        <h2>12. Contato</h2>
        <p>Dúvidas sobre estes Termos: {BRAND.supportEmail}.</p>
      </section>
    </LegalLayout>
  );
}
