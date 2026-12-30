import type { Metadata } from 'next';
import Link from 'next/link';
import { FormularioCriarEvento } from '@/componentes/eventos/FormularioCriarEvento';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { podeCriarEventos } from '@/servidor/piloto';
import { comissaoIngressos } from '@/servidor/pagamentos/config';
import { listarCategorias } from '@/servidor/servicos/categorias';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('A criar evento') };
}

export default async function PaginaCriarEvento({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const utilizador = await exigirVerificadoPagina('/vender/criar');
  if (!podeCriarEventos(utilizador)) {
    return (
      <section className="contentor contentor--gestao">
        <h1 className="titulo-pilula">{t('A CRIAR EVENTO')}</h1>
        <p className="vazio">{t('Estamos numa fase piloto: por agora, só organizadores convidados criam eventos.')} <Link href="/contacto">{t('Contacte-nos')}</Link></p>
      </section>
    );
  }
  const categorias = await listarCategorias();
  return (
    <section className="contentor contentor--gestao">
      <h1 className="titulo-pilula">{t('A CRIAR EVENTO')}</h1>
      <FormularioCriarEvento categorias={categorias} comissao={comissaoIngressos()} />
    </section>
  );
}
