export interface EventoDemo {
  id: string; titulo: string; local: string; categoria: string; formato: 'Presencial' | 'Online' | 'Híbrido';
  dataInicio: string; dataFim?: string; horario: string; descricao: string;
  organizador: Organizador; palavrasChave: string[]; gradiente: string; imagem?: string; destaque?: boolean; geridoPeloUtilizador?: boolean;
  ingressos: { id: string; nome: string; preco: number; lugares: number; vendidos: number }[];
}
interface Organizador { nome: string; email: string; contacto: string }

const org = (nome: string, email: string, contacto = '900 000 000'): Organizador => ({ nome, email, contacto });

/** Dados de demonstração usados por `npm run bd:semente`. */
export const eventosDemo: EventoDemo[] = [
  {
    id: 'running-gsc', titulo: 'Running | GSC', local: 'Morro Bento', categoria: 'desporto', formato: 'Presencial',
    dataInicio: '2027-10-30', horario: '07h00', destaque: true,
    descricao: 'Corrida de 7 km organizada pela Luanda Hub. Concentração às 06h30 e partida às 07h00. Inclui kit do atleta e medalha de participação.',
    organizador: org('Luanda Hub', 'geral@luandahub.ao'),
    palavrasChave: ['corrida', 'running', 'atletismo', '7km'],
    gradiente: 'linear-gradient(160deg,#1e88e5,#0d47a1)', imagem: '/imagens/eventos/running-gsc.jpg',
    ingressos: [{ id: 'normal', nome: 'Normal', preco: 5000, lugares: 500, vendidos: 120 }],
  },
  {
    id: 'business-summit', titulo: 'Business Summit', local: 'Benguela', categoria: 'conferencias-e-workshops', formato: 'Presencial',
    dataInicio: '2027-07-10', dataFim: '2027-07-12', horario: '10h00 - 17h00', destaque: true,
    descricao: 'O Benguela Business Summit está de volta. Três dias de debates, investimento e negócios.',
    organizador: org('Benguela Business Summit', 'info@benguelasummit.ao'),
    palavrasChave: ['negócios', 'empreendedorismo', 'benguela'],
    gradiente: 'linear-gradient(160deg,#ef8a4b,#4a5a8a)', imagem: '/imagens/eventos/business-summit.jpg',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 30000, lugares: 400, vendidos: 210 },
      { id: 'vip', nome: 'VIP', preco: 90000, lugares: 80, vendidos: 35 },
    ],
  },
  {
    id: 'brunch-mangais', titulo: 'Brunch Mangais', local: 'Mangais', categoria: 'brunch', formato: 'Presencial',
    dataInicio: '2027-11-08', dataFim: '2027-11-09', horario: '10h00 - 17h00', destaque: true,
    descricao: 'Um fim-de-semana de brunch ao ar livre, junto aos mangais, com música ao vivo, cestas de piquenique e actividades para toda a família.',
    organizador: org('Mangais Resort', 'reservas@mangais.ao', '924 227 869'),
    palavrasChave: ['brunch', 'piquenique', 'família', 'gastronomia'],
    gradiente: 'linear-gradient(160deg,#4caf50,#1b5e20)', imagem: '/imagens/eventos/brunch-mangais.jpg',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 20000, lugares: 300, vendidos: 90 },
      { id: 'vip', nome: 'VIP', preco: 90000, lugares: 60, vendidos: 22 },
    ],
  },
  {
    id: 'fin-summit', titulo: 'FIN SUMMIT', local: 'CCTA', categoria: 'conferencias-e-workshops', formato: 'Presencial',
    dataInicio: '2027-11-01', dataFim: '2027-11-02', horario: '08h00 - 18h00', destaque: true,
    descricao: 'Cimeira de investimento e finanças: fundos de investimento em Angola e o motor do crescimento do mercado.',
    organizador: org('FIN Summit', 'info@finsummit.ao'),
    palavrasChave: ['finanças', 'investimento', 'mercado de capitais'],
    gradiente: 'linear-gradient(160deg,#00695c,#004d40)', imagem: '/imagens/eventos/fin-summit.jpg',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 25000, lugares: 600, vendidos: 340 },
      { id: 'vip', nome: 'VIP', preco: 80000, lugares: 100, vendidos: 61 },
    ],
  },
  {
    id: 'angola-oil-gas', titulo: 'Angola Oil & Gás', local: 'Luanda', categoria: 'conferencias-e-workshops', formato: 'Presencial',
    dataInicio: '2027-09-09', dataFim: '2027-09-10', horario: '08h00 - 18h00', destaque: true,
    descricao: 'Líderes da indústria a debater o futuro do sector petrolífero e do gás em Angola.',
    organizador: org('Angola Oil & Gas', 'info@angolaoilgas.ao'),
    palavrasChave: ['petróleo', 'gás', 'energia', 'indústria'],
    gradiente: 'linear-gradient(160deg,#607d8b,#263238)', imagem: '/imagens/eventos/angola-oil-gas.jpg',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 45000, lugares: 700, vendidos: 280 },
      { id: 'vip', nome: 'VIP', preco: 150000, lugares: 120, vendidos: 48 },
    ],
  },
  {
    id: 'concerto-toto-st', titulo: 'Concerto Toto ST', local: 'Palácio da Justiça', categoria: 'concertos', formato: 'Presencial',
    dataInicio: '2027-07-27', horario: '19h00', destaque: true,
    descricao: 'Toto ST ao vivo no Palácio da Justiça. Uma noite de música angolana com convidados especiais.',
    organizador: org('Nova Era Produções', 'produtora@novaera.ao'),
    palavrasChave: ['música', 'concerto', 'ao vivo'],
    gradiente: 'linear-gradient(160deg,#ffb300,#e65100)', imagem: '/imagens/eventos/concerto-toto-st.jpg',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 15000, lugares: 1500, vendidos: 820 },
      { id: 'vip', nome: 'VIP', preco: 60000, lugares: 200, vendidos: 144 },
    ],
  },
  {
    id: 'conferencia-propriedade-intelectual', titulo: 'Conferência Internacional Sobre Propriedade Intelectual',
    local: 'Hotel Intercontinental', categoria: 'conferencias-e-workshops', formato: 'Presencial',
    dataInicio: '2027-03-24', dataFim: '2027-03-25', horario: '09h00 - 15h00', geridoPeloUtilizador: true,
    descricao: 'Dois dias de painéis sobre direitos de autor, marcas, patentes e a protecção da criação intelectual em África.',
    organizador: org('Intelektual', 'geral@intelektual.ao'),
    palavrasChave: ['direito', 'propriedade intelectual', 'patentes', 'marcas'],
    gradiente: 'linear-gradient(160deg,#283593,#1a237e)',
    ingressos: [
      { id: 'normal', nome: 'Normal', preco: 20000, lugares: 800, vendidos: 790 },
      { id: 'vip', nome: 'VIP', preco: 90000, lugares: 200, vendidos: 196 },
    ],
  },
  {
    id: 'o-mundo-de-mwana', titulo: 'O Mundo de Mwana', local: 'Elinga Teatro', categoria: 'artes-e-teatro', formato: 'Presencial',
    dataInicio: '2027-05-14', dataFim: '2027-05-16', horario: '20h00',
    descricao: 'Peça de teatro sobre a infância e a memória, com encenação de um colectivo de jovens artistas luandenses.',
    organizador: org('Colectivo Mwana', 'teatro@mwana.ao'),
    palavrasChave: ['teatro', 'peça', 'artes'],
    gradiente: 'linear-gradient(160deg,#8e1b1b,#3b0a0a)',
    ingressos: [{ id: 'normal', nome: 'Normal', preco: 8000, lugares: 250, vendidos: 40 }],
  },
  {
    id: 'cinema-ao-ar-livre', titulo: 'Cinema ao Ar Livre', local: 'Ilha de Luanda', categoria: 'cinema', formato: 'Presencial',
    dataInicio: '2027-06-05', horario: '19h30',
    descricao: 'Sessão de cinema ao pôr-do-sol com curtas-metragens angolanas e debate com os realizadores.',
    organizador: org('Cine Luanda', 'cine@cineluanda.ao'),
    palavrasChave: ['cinema', 'curtas', 'ar livre'],
    gradiente: 'linear-gradient(160deg,#6d1b1b,#1a0000)',
    ingressos: [{ id: 'normal', nome: 'Normal', preco: 6000, lugares: 300, vendidos: 75 }],
  },
  {
    id: 'workshop-fotografia', titulo: 'Workshop de Fotografia', local: 'Talatona', categoria: 'formacoes', formato: 'Híbrido',
    dataInicio: '2027-04-17', horario: '09h00 - 13h00',
    descricao: 'Formação prática de fotografia: composição, luz natural e edição básica. Traga a sua câmara ou telemóvel.',
    organizador: org('Estúdio Foco', 'ola@estudiofoco.ao'),
    palavrasChave: ['fotografia', 'formação', 'workshop'],
    gradiente: 'linear-gradient(160deg,#8d6e63,#3e2723)',
    ingressos: [{ id: 'normal', nome: 'Normal', preco: 12000, lugares: 40, vendidos: 28 }],
  },
];
