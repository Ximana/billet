import type { Metadata } from 'next';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Ingressos') };
}

export default async function PaginaIngressosAdmin({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/ingressos');
  return (
    <>
      <p className="admin__nota">{t('Anule um ingresso em caso de fraude ou para o reembolsar. O código deixa de ser aceite à porta.')}</p>
      <BotaoModal url="/api/admin/ingressos/anular" rotulo={t('Anular ingresso')} titulo={t('Anular ingresso')} classe="botao--vermelho"
        sucesso={t('Ingresso anulado.')}
        campos={[{ nome: 'codigo', rotulo: t('Código do ingresso') }, { nome: 'motivo', rotulo: t('Motivo'), tipo: 'textarea' }, { nome: 'reembolsar', rotulo: t('Reembolsar o valor pago'), tipo: 'checkbox' }]} />
    </>
  );
}
