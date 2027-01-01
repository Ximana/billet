import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FormularioCriarEvento } from '@/componentes/eventos/FormularioCriarEvento';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { comissaoIngressos } from '@/servidor/pagamentos/config';
import { listarCategorias } from '@/servidor/servicos/categorias';
import { obterEventoParaEditar } from '@/servidor/servicos/edicao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Editar evento') };
}

export default async function PaginaEditarEvento({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma, id } = await params; const t = tradutor(idioma);
  const u = await exigirVerificadoPagina(`/vender/gerir/${id}/editar`);
  const e = await obterEventoParaEditar(id, u).catch((erro) => {
    if (erro instanceof ErroAplicacao) notFound();
    throw erro;
  });
  if (e.estado === 'CANCELADO') notFound();
  const { organizador, nome, palavrasChave, contacto, email, descricao, iban, ligacaoAcesso } = e;
  return (
    <section className="contentor">
      <p className="migalhas"><Link href={`/vender/gerir/${id}`}>{nome}</Link> / {t('Editar')}</p>
      <h1 className="titulo-pilula">{t('EDITAR EVENTO')}</h1>
      {e.pendente && <p className="aviso">{t('Há alterações à espera de aprovação. Se guardar de novo, substitui-as.')}</p>}
      <FormularioCriarEvento categorias={await listarCategorias()} comissao={comissaoIngressos()} edicao={{
        slug: id, publicado: e.estado === 'PUBLICADO' || e.estado === 'ARQUIVADO', imagem: e.imagem,
        campos: { organizador, nome, palavrasChave, contacto, email, descricao, iban, ligacaoAcesso }, sessoes: e.sessoes, ingressos: e.ingressos,
      }} />
    </section>
  );
}
