import type { Valores, Conteudo } from './tipos';

/** Textos em português de Angola. O português de Portugal é derivado destes. */
export const pt = (v: Valores): Conteudo => ({
  documentos: {
    termos: {
      titulo: 'Termos de utilização',
      seccoes: [
        { titulo: '1. O que é a Billet', paragrafos: [
          'A Billet é uma plataforma de venda e gestão digital de ingressos. Os eventos são criados e realizados pelos organizadores, que são os responsáveis pelo programa, pelo local, pela segurança e pelo cumprimento da lei. A Billet vende os ingressos em nome deles e não organiza os eventos.',
          'Ao criar uma conta ou fazer uma compra, aceita estes termos, a Política de privacidade e a Política de reembolso.',
        ] },
        { titulo: '2. Conta', paragrafos: [
          'Para comprar ou vender precisa de uma conta com o email confirmado e de ter capacidade legal para contratar. Os dados indicados devem ser verdadeiros e estar actualizados.',
          'É responsável por guardar a sua palavra-passe e pelo que for feito com a sua conta. Avise-nos se suspeitar de utilização não autorizada.',
        ] },
        { titulo: '3. Compra e pagamento', paragrafos: [
          `Os preços são apresentados em kwanzas. Ao iniciar a compra, os lugares ficam reservados por tempo limitado: ${v.express} minutos no Multicaixa Express e ${v.referencia} minutos no pagamento por referência.`,
          'Os ingressos só são emitidos depois de o pagamento ser confirmado. Se o pagamento chegar fora do prazo e já não houver lugares, o valor é reembolsado.',
        ] },
        { titulo: '4. Ingressos', paragrafos: [
          'Cada ingresso tem um código QR único. Guarde-o como se fosse dinheiro: quem o apresentar primeiro pode entrar. Cada ingresso permite uma entrada em cada dia de sessão do evento.',
          'Pode transferir um ingresso para outra conta. O código antigo deixa de ser válido e quem recebe não herda o direito a reembolso por alteração do evento.',
          'É proibido falsificar ou duplicar ingressos ou revendê-los de forma enganosa. A Billet pode anular ingressos em caso de fraude.',
        ] },
        { titulo: '5. Utilização aceitável', paragrafos: [
          'Não pode usar a plataforma para fins ilícitos, publicar conteúdos que não lhe pertencem, ofensivos ou enganosos, nem tentar contornar a segurança do sistema. A Billet pode recusar ou retirar conteúdos e suspender contas que violem estes termos.',
        ] },
        { titulo: '6. Responsabilidade', paragrafos: [
          'O organizador responde pela realização do evento. A Billet responde pelo funcionamento da venda e dos ingressos, nos limites permitidos pela lei. Nada nestes termos retira direitos que a lei reconheça ao consumidor.',
        ] },
        { titulo: '7. Alterações e lei aplicável', paragrafos: [
          'Podemos actualizar estes termos. A versão aceite em cada registo e compra fica registada. Aplica-se a lei angolana e são competentes os tribunais de Luanda, sem prejuízo dos direitos do consumidor.',
        ] },
      ],
    },
    privacidade: {
      titulo: 'Política de privacidade',
      seccoes: [
        { titulo: '1. Que dados recolhemos', paragrafos: [
          'Conta: nome, email, telefone, idioma e palavra-passe (guardada apenas de forma cifrada e irreversível).',
          'Compras: pedidos, ingressos, pagamentos e entradas nos eventos. Não guardamos dados de cartões.',
          'Organizadores, influenciadores e espaços: dados do perfil ou do evento, fotografias e, para pagamentos, o IBAN.',
          'Dados técnicos: endereço IP (para limitar abusos) e medições de desempenho das páginas, sem identificar o visitante.',
        ] },
        { titulo: '2. Para que os usamos', paragrafos: [
          'Para criar a conta, vender e validar ingressos, pagar aos organizadores, enviar emails sobre as suas operações, prevenir fraude e cumprir obrigações legais. Não vendemos os seus dados.',
        ] },
        { titulo: '3. Com quem são partilhados', paragrafos: [
          'O organizador de um evento vê os dados necessários para gerir as vendas e a entrada. Os contactos de um espaço são mostrados a utilizadores com conta confirmada.',
          'Usamos prestadores de serviços para alojamento (Vercel), base de dados (Neon), imagens e vídeos (Cloudinary), envio de email (Brevo) e processamento de pagamentos. Alguns podem tratar dados fora de Angola.',
        ] },
        { titulo: '4. Quanto tempo ficam guardados', paragrafos: [
          'Enquanto a conta existir. Ao eliminar a conta, os dados pessoais são apagados ou tornados anónimos; os registos de vendas e pagamentos são conservados pelo prazo exigido por lei.',
        ] },
        { titulo: '5. Os seus direitos', paragrafos: [
          'Nos termos da Lei n.º 22/11, de Protecção de Dados Pessoais, pode aceder, corrigir, eliminar e opor-se ao tratamento dos seus dados. Em «A minha conta» pode alterar os dados, descarregá-los e eliminar a conta. Para outros pedidos, contacte-nos. Pode também apresentar queixa à Agência de Protecção de Dados.',
        ] },
        { titulo: '6. Cookies e armazenamento no navegador', paragrafos: [
          'Usamos um cookie para manter a sessão iniciada e outro para o idioma escolhido. O carrinho e os favoritos ficam guardados no seu navegador. Não usamos cookies de publicidade.',
        ] },
      ],
    },
    reembolsos: {
      titulo: 'Política de reembolso e cancelamento',
      seccoes: [
        { titulo: '1. Evento cancelado', paragrafos: [
          'Se o evento for cancelado, os ingressos são anulados, é avisado por email e o valor pago fica registado para reembolso, sem que precise de o pedir.',
        ] },
        { titulo: '2. Mudança de data ou de local', paragrafos: [
          'Se a data ou o local mudarem depois da sua compra, pode manter o ingresso ou pedir o reembolso em «Meus ingressos», desde que o ingresso ainda não tenha sido usado nem transferido.',
        ] },
        { titulo: '3. Outras situações', paragrafos: [
          'Fora destes casos, e dos pagamentos em duplicado ou fora do prazo (que são devolvidos), os ingressos não são reembolsados, sem prejuízo dos direitos que a lei reconheça ao consumidor.',
        ] },
        { titulo: '4. Como é feito', paragrafos: [
          'É devolvido o preço pago pelo ingresso. O prazo e o meio dependem da forma de pagamento usada; a Billet avisa por email quando o reembolso for feito. Se não o receber, contacte-nos.',
        ] },
      ],
    },
    organizadores: {
      titulo: 'Condições para organizadores',
      seccoes: [
        { titulo: '1. O seu evento', paragrafos: [
          'Declara que pode realizar o evento, que tem as autorizações e licenças necessárias e o direito de usar os textos e imagens que publica. Os eventos são revistos antes de publicados, e certas alterações voltam a ser revistas.',
        ] },
        { titulo: '2. Comissão e pagamento', paragrafos: [
          `A Billet retém ${v.comissao}% de cada ingresso vendido. O restante é transferido para o IBAN indicado depois de o evento terminar e de a sua identidade ser confirmada. Os reembolsos são descontados do valor a transferir.`,
          'Os impostos sobre as suas receitas são da sua responsabilidade.',
        ] },
        { titulo: '3. Cancelamentos e compradores', paragrafos: [
          'Se cancelar ou alterar o evento, deve fazê-lo na plataforma, para que os compradores sejam avisados e reembolsados. Responde perante eles pela realização do evento.',
          'Os dados dos compradores só podem ser usados para gerir o evento.',
        ] },
      ],
    },
    influenciadores: {
      titulo: 'Condições para influenciadores',
      seccoes: [
        { titulo: '1. Perfil', paragrafos: [
          'O perfil é revisto antes de publicado. O nome, a descrição, os seguidores e as redes indicadas devem ser verdadeiros e as imagens suas ou autorizadas.',
        ] },
        { titulo: '2. Campanhas e cachê', paragrafos: [
          `Pode aceitar, recusar ou negociar cada proposta. Sobre o cachê acordado, a Billet retém ${v.comissaoCache}%. O restante é pago depois de a campanha estar paga e aprovada. Se a campanha for recusada, o anunciante é reembolsado.`,
        ] },
        { titulo: '3. Publicações', paragrafos: [
          'Deve cumprir o acordado, identificar as publicações como publicidade e respeitar a lei.',
        ] },
      ],
    },
    espacos: {
      titulo: 'Condições para espaços de eventos',
      seccoes: [
        { titulo: '1. Cadastro', paragrafos: [
          'O cadastro é gratuito e revisto antes de publicado. Declara que pode arrendar o espaço, que a informação é verdadeira e que pode usar as fotografias.',
        ] },
        { titulo: '2. Contactos e contratos', paragrafos: [
          'Os contactos indicados são mostrados a utilizadores com conta confirmada. A Billet apenas põe as partes em contacto: o preço, o contrato e o pagamento do espaço são combinados directamente entre elas.',
        ] },
      ],
    },
  },
  perguntas: [
    { pergunta: 'Preciso de conta para comprar?', resposta: 'Sim. Crie a conta, confirme o email através da ligação que enviamos e pode comprar.' },
    { pergunta: 'Como posso pagar?', resposta: `Por Multicaixa Express ou por referência. A referência pode ser paga num ATM, no Multicaixa Express ou no Internet Banking, em ${v.referencia} minutos.` },
    { pergunta: 'Onde estão os meus ingressos?', resposta: 'Em «Meus ingressos», no menu da conta, e no email enviado depois do pagamento.' },
    { pergunta: 'Preciso de imprimir o ingresso?', resposta: 'Não. Basta mostrar o código QR no telemóvel.' },
    { pergunta: 'Posso dar o meu ingresso a outra pessoa?', resposta: 'Sim. Em «Meus ingressos», escolha transferir e indique o email da conta de quem recebe.' },
    { pergunta: 'Posso pedir o dinheiro de volta?', resposta: 'Se o evento for cancelado, o reembolso é automático. Se mudar de data ou de local, pode pedi-lo em «Meus ingressos». Veja a Política de reembolso.' },
    { pergunta: 'Como vendo ingressos do meu evento?', resposta: 'Entre na sua conta, escolha «Vender Billet», preencha os dados do evento e aguarde a aprovação.' },
    { pergunta: 'Quanto custa vender na Billet?', resposta: `A Billet retém ${v.comissao}% de cada ingresso vendido. O restante é transferido depois do evento.` },
    { pergunta: 'Esqueci a palavra-passe. E agora?', resposta: 'Na página «Entrar», escolha «Esqueceu a palavra-passe?» e siga a ligação que enviamos por email.' },
    { pergunta: 'Como elimino a minha conta?', resposta: 'Em «A minha conta», na secção Privacidade. Não é possível enquanto houver eventos, ingressos, reembolsos ou valores pendentes.' },
  ],
});
