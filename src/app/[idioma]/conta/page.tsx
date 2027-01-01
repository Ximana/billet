import type { Metadata } from 'next';
import { FormularioPerfil } from '@/componentes/conta/FormularioPerfil';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { historicoPedidos } from '@/servidor/servicos/conta';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('A minha conta') };
}

const ESTADOS = { PENDENTE: 'Por pagar', PAGO: 'Pago', CANCELADO: 'Cancelado', EXPIRADO: 'Expirado', REEMBOLSAR: 'A reembolsar', REEMBOLSADO: 'Reembolsado' } as const;

export default async function PaginaConta({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const u = await exigirSessaoPagina('/conta');
  const pedidos = await historicoPedidos(u.id);
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('A MINHA CONTA')}</h1>
      <div className="conta">
        <section>
          <h2>{t('Os meus dados')}</h2>
          <FormularioPerfil nome={u.nome} contacto={u.contacto ?? ''} idioma={idioma} />
        </section>
        <section>
          <h2>{t('Acesso')}</h2>
          <p>{u.email}</p>
          <div className="conta__botoes">
            <BotaoModal url="/api/conta" extra={{ accao: 'EMAIL' }} rotulo={t('Mudar email')} titulo={t('Mudar email')} classe="botao--amarelo"
              sucesso={t('Enviámos uma ligação para o novo endereço. O email só muda depois de a abrir.')}
              campos={[{ nome: 'email', rotulo: t('Novo email'), tipo: 'email' }, { nome: 'actual', rotulo: t('Palavra-passe actual'), tipo: 'password' }]} />
            <BotaoModal url="/api/conta" extra={{ accao: 'PALAVRA_PASSE' }} rotulo={t('Mudar palavra-passe')} titulo={t('Mudar palavra-passe')} classe="botao--amarelo"
              sucesso={t('Palavra-passe alterada. As outras sessões foram terminadas.')}
              campos={[{ nome: 'actual', rotulo: t('Palavra-passe actual'), tipo: 'password' }, { nome: 'nova', rotulo: t('Nova palavra-passe'), tipo: 'password' }]} />
          </div>
        </section>
        <section>
          <h2>{t('Os meus pedidos')}</h2>
          {pedidos.length === 0 ? <p className="vazio">{t('Ainda não fez compras.')}</p> : (
            <div className="tabela-rolavel">
              <table className="tabela">
                <thead><tr><th>{t('Data')}</th><th>{t('Ingressos')}</th><th>{t('Valor')}</th><th>{t('Estado')}</th></tr></thead>
                <tbody>
                  {pedidos.map((p) => (
                    <tr key={p.id}><td>{formatarDataHora(p.criadoEm, idioma)}</td><td>{p.itens.join(' · ')}</td><td>{formatarKz(p.total, idioma)}</td><td>{t(ESTADOS[p.estado])}{p.porPagar && <><br /><small>{t('Entidade {entidade} · Referência {referencia} · pague até {ate}', { entidade: p.porPagar.entidade, referencia: p.porPagar.referencia, ate: formatarDataHora(p.porPagar.ate, idioma) })}</small></>}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section>
          <h2>{t('Privacidade')}</h2>
          <div className="conta__botoes">
            <a className="botao botao--pequeno botao--cinza" href="/api/conta" download>{t('Descarregar os meus dados')}</a>
            <BotaoModal url="/api/conta" extra={{ accao: 'ELIMINAR' }} rotulo={t('Eliminar conta')} titulo={t('Eliminar conta')} classe="botao--vermelho" destino="/"
              texto={t('Não pode ser desfeito. Os seus dados pessoais são apagados; os registos de vendas ficam anónimos.')}
              campos={[{ nome: 'actual', rotulo: t('Palavra-passe actual'), tipo: 'password' }]} />
          </div>
        </section>
      </div>
    </section>
  );
}
