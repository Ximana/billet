import type { Metadata } from 'next';
import Link from 'next/link';
import { FormularioInfluenciador } from '@/componentes/publicidade/FormularioInfluenciador';
import { NegociacaoProposta } from '@/componentes/publicidade/NegociacaoProposta';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarPropostasInfluenciador } from '@/servidor/servicos/campanhas';
import { obterMeuPerfil } from '@/servidor/servicos/influenciadores';
import { COMISSAO_PERCENTAGEM, ROTULO_INFLUENCIADOR } from '@/utilitarios/publicidade';

export const metadata: Metadata = { title: 'Área do influenciador' };
export const dynamic = 'force-dynamic';

export default async function PaginaInfluenciador() {
  const u = await exigirVerificadoPagina('/publicitar/influenciador');
  const perfil = await obterMeuPerfil(u.id);
  const propostas = perfil?.estado === 'APROVADO' ? await listarPropostasInfluenciador(u.id) : [];
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">ÁREA DO INFLUENCIADOR</h1>
      {!perfil && <p className="pub-ajuda">Cadastre o seu perfil para receber propostas de eventos. A Billet intermedeia a negociação e retém {COMISSAO_PERCENTAGEM}% do cachê acordado.</p>}
      {perfil && (
        <div className={`pub-aviso pub-aviso--${perfil.estado === 'APROVADO' ? 'activa' : perfil.estado === 'PENDENTE' ? 'em_analise' : 'recusada'}`}>
          <strong>{ROTULO_INFLUENCIADOR[perfil.estado]}</strong>
          {perfil.estado === 'PENDENTE' && <span>A nossa equipa está a analisar o seu perfil. Avisamos por email.</span>}
          {perfil.estado === 'APROVADO' && <span>O seu perfil está visível no <Link href="/publicitar/influenciadores">catálogo</Link>.</span>}
          {(perfil.estado === 'RECUSADO' || perfil.estado === 'SUSPENSO') && <span>Motivo: {perfil.motivoRecusa ?? 'não indicado'}.{perfil.estado === 'RECUSADO' ? ' Corrija o perfil e volte a enviá-lo.' : ''}</span>}
        </div>
      )}

      {perfil?.estado === 'APROVADO' && (
        <>
          <h2 className="pub-titulo">Propostas</h2>
          {propostas.length === 0 ? <p className="vazio">Ainda não recebeu propostas.</p> : <div className="pub-propostas">{propostas.map((p) => <NegociacaoProposta key={p.id} proposta={p} />)}</div>}
        </>
      )}

      {perfil?.estado !== 'SUSPENSO' && <FormularioInfluenciador perfil={perfil} />}
    </section>
  );
}
