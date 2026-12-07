import type { Metadata } from 'next';
import { ListaIngressos } from '@/componentes/ingressos/ListaIngressos';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { listarMeusIngressos } from '@/servidor/servicos/ingressos';

export const metadata: Metadata = { title: 'Meus ingressos' };

export default async function PaginaMeusIngressos() {
  const utilizador = await exigirSessaoPagina('/meus-ingressos');
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">MEUS INGRESSOS</h1>
      <ListaIngressos ingressos={await listarMeusIngressos(utilizador.id)} />
    </section>
  );
}
