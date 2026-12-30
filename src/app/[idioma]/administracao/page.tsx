import Link from 'next/link';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEventosAdmin, obterResumo } from '@/servidor/servicos/administracao';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export default async function PaginaResumoAdmin({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao');
  const [r, pendentes] = await Promise.all([obterResumo(), listarEventosAdmin('PENDENTE')]);

  const cartoes = [
    { rotulo: 'Receita bruta', valor: formatarKz(r.receita, idioma) },
    { rotulo: 'Ingressos emitidos', valor: String(r.ingressos) },
    { rotulo: 'Utilizadores', valor: String(r.utilizadores) },
    { rotulo: 'Eventos publicados', valor: String(r.eventos.PUBLICADO ?? 0) },
    { rotulo: 'Eventos pendentes', valor: String(r.pendencias.eventos), alerta: r.pendencias.eventos > 0, href: '/administracao/eventos' },
    { rotulo: 'Reembolsos a tratar', valor: String(r.pendencias.reembolsos), alerta: r.pendencias.reembolsos > 0, href: '/administracao/reembolsos' },
    { rotulo: 'Emails falhados', valor: String(r.emailsFalhados), alerta: r.emailsFalhados > 0, href: '/administracao/emails?estado=FALHADO' },
  ];

  return (
    <>
      <div className="admin__cartoes">
        {cartoes.map((c) => {
          const conteudo = <><span>{t(c.rotulo)}</span><strong>{c.valor}</strong></>;
          const classe = `admin__cartao${c.alerta ? ' admin__cartao--alerta' : ''}`;
          return c.href ? <Link key={c.rotulo} href={c.href} className={classe}>{conteudo}</Link> : <div key={c.rotulo} className={classe}>{conteudo}</div>;
        })}
      </div>

      <h2 className="admin__subtitulo">{t('Eventos a aguardar aprovação')}</h2>
      {pendentes.length === 0 ? (
        <p className="vazio">{t('Não há eventos pendentes.')}</p>
      ) : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Evento')}</th><th>{t('Organizador')}</th><th>{t('Submetido em')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {pendentes.slice(0, 8).map(({ evento, dono, criadoEm }) => (
                <tr key={evento.id}>
                  <td>{evento.titulo}</td><td>{dono.nome}</td><td>{formatarDataHora(criadoEm, idioma)}</td>
                  <td><Link href="/administracao/eventos">{t('Analisar')}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
