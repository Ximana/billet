import type { Metadata } from 'next';
import { FormularioEspaco } from '@/componentes/lugares/FormularioEspaco';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Cadastrar espaço') };
}

export default async function PaginaCadastrarEspaco({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirVerificadoPagina('/lugares/cadastrar');
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">{t('CADASTRAR ESPAÇO')}</h1>
      <p className="migalhas">{t('Divulgue o seu espaço a quem organiza eventos. O cadastro é gratuito e passa por aprovação.')}</p>
      <FormularioEspaco />
    </section>
  );
}
