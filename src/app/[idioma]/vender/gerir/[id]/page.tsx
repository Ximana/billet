import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { PainelGestao } from '@/componentes/eventos/PainelGestao';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterEventoGerido } from '@/servidor/servicos/eventos';
import type { Evento } from '@/tipos';
import { comissaoIngressos } from '@/servidor/pagamentos/config';
import { obterContaEvento } from '@/servidor/servicos/repasses';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('A gerir evento') };
}

export default async function PaginaGerirEvento({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { id } = await params;
  const utilizador = await exigirSessaoPagina(`/vender/gerir/${id}`);

  let evento: Evento;
  try {
    evento = await obterEventoGerido(id, utilizador.id, utilizador.papel === 'ADMIN');
  } catch (e) {
    if (e instanceof ErroAplicacao) notFound();
    throw e;
  }

  const conta = await obterContaEvento(id);

  return (
    <section className="contentor contentor--gestao">
      <p className="migalhas"><Link href="/vender/gerir">{t('Os meus eventos')}</Link> / {evento.titulo}</p>
      <h1 className="titulo-pilula">{t('A GERIR EVENTO')}</h1>
      <PainelGestao evento={evento} categoria={evento.categoriaNome} />
      {evento.estado === 'CANCELADO' ? <p className="aviso">{t('Este evento foi cancelado. Os ingressos foram anulados.')}</p> : !evento.terminado && (
        <div className="compra__accoes">
          <Link href={`/vender/gerir/${id}/editar`} className="botao botao--pequeno botao--amarelo">{t('Editar evento')}</Link>
          <BotaoModal url={`/api/gestao/eventos/${id}/cancelar`} rotulo={t('Cancelar evento')} titulo={t('Cancelar evento')} classe="botao--vermelho"
            texto={t('Não pode ser desfeito. Os ingressos são anulados, os compradores são avisados e os valores pagos ficam a reembolsar.')}
            campos={[{ nome: 'motivo', rotulo: t('Motivo'), tipo: 'textarea' }]} />
        </div>
      )}
      <h2>{t('Pagamentos da Billet')}</h2>
      {evento.estado !== 'CANCELADO' && (
        <div className="compra__accoes">
          <BotaoModal url={`/api/gestao/eventos/${id}/iban`} rotulo={t('Corrigir IBAN')} titulo={t('Corrigir IBAN')} classe="botao--contorno"
            texto={t('A identidade do titular volta a ser verificada antes do próximo pagamento.')} campos={[{ nome: 'iban', rotulo: 'IBAN' }]} />
        </div>
      )}
      <p>{t('A Billet retém {percentagem}% de cada ingresso vendido e transfere o restante para o seu IBAN depois de o evento terminar.', { percentagem: comissaoIngressos() })}</p>
      {conta && conta.porPagar.bruto > 0 && (
        <ul className="gestao__valores">
          <li>{t('Vendas por transferir')}: <strong>{formatarKz(conta.porPagar.bruto, idioma)}</strong></li>
          <li>{t('Comissão')}: <strong>{formatarKz(conta.porPagar.comissao, idioma)}</strong></li>
          <li>{t('A receber')}: <strong>{formatarKz(conta.porPagar.liquido, idioma)}</strong></li>
        </ul>
      )}
      {conta?.pagos.map((r) => (
        <p key={r.id}>{t('Transferidos {valor} em {data} (comprovativo {comprovativo}).', { valor: formatarKz(r.liquido, idioma), data: formatarDataHora(r.pagoEm, idioma), comprovativo: r.comprovativo })}</p>
      ))}
    </section>
  );
}
