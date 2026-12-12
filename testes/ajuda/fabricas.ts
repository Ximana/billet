import bcrypt from 'bcryptjs';
import { bd } from './bd';

let contador = 0;
const unico = () => `${Date.now().toString(36)}${++contador}`;
// Custo 4 (em vez de 12) para os testes não demorarem.
const HASH = bcrypt.hashSync('Palavra#123', 4);
export const PALAVRA_PASSE_TESTE = 'Palavra#123';

export async function criarUtilizador(o: { verificado?: boolean; papel?: 'UTILIZADOR' | 'ADMIN'; nome?: string; email?: string } = {}) {
  const id = unico();
  return bd.utilizador.create({
    data: {
      nome: o.nome ?? `Utilizador ${id}`, email: o.email ?? `u${id}@teste.ao`, contacto: '911111111',
      palavraPasseHash: HASH, papel: o.papel ?? 'UTILIZADOR', emailVerificadoEm: o.verificado === false ? null : new Date(),
    },
  });
}

export async function obterCategoriaTeste() {
  return bd.categoria.upsert({ where: { slug: 'teste' }, update: {}, create: { slug: 'teste', nome: 'Teste', gradiente: 'linear-gradient(#000,#111)' } });
}

interface OpcoesEvento {
  donoId: string;
  estado?: 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO';
  vendasEncerradas?: boolean;
  tipos?: { nome: string; preco: number; lugares: number; vendidos?: number }[];
}

export async function criarEventoDemo(o: OpcoesEvento) {
  const categoria = await obterCategoriaTeste();
  const id = unico();
  return bd.evento.create({
    data: {
      slug: `evento-${id}`, titulo: `Evento ${id}`, local: 'Luanda', formato: 'PRESENCIAL',
      dataInicio: new Date('2030-05-10T00:00:00Z'), horario: '09h00 - 17h00', descricao: 'Descrição de teste do evento.',
      palavrasChave: ['teste'], textoPesquisa: `evento ${id} luanda teste`, gradiente: 'linear-gradient(#000,#111)',
      nomeOrganizador: 'Organizador Teste', emailOrganizador: 'org@teste.ao', contactoOrganizador: '922222222',
      iban: `AO06${'0'.repeat(21)}`, estado: o.estado ?? 'PUBLICADO', vendasEncerradas: o.vendasEncerradas ?? false,
      categoriaId: categoria.id, donoId: o.donoId,
      sessoes: { create: [{ data: new Date('2030-05-10T00:00:00Z'), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', formato: 'PRESENCIAL', categoriaId: categoria.id }] },
      tiposIngresso: { create: (o.tipos ?? [{ nome: 'Normal', preco: 10000, lugares: 10 }]).map((t) => ({ nome: t.nome, preco: t.preco, lugares: t.lugares, vendidos: t.vendidos ?? 0 })) },
    },
    include: { tiposIngresso: { orderBy: { preco: 'asc' } }, sessoes: true },
  });
}

/** Devolve o tipo de ingresso pelo nome. */
export const tipoDe = (evento: Awaited<ReturnType<typeof criarEventoDemo>>, nome = 'Normal') => {
  const t = evento.tiposIngresso.find((x) => x.nome === nome);
  if (!t) throw new Error(`Tipo ${nome} não existe`);
  return t;
};
