import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FormularioEspaco } from '@/componentes/lugares/FormularioEspaco';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterMeuEspaco } from '@/servidor/servicos/espacos';
import type { Espaco } from '@/tipos';

export const metadata: Metadata = { title: 'Editar espaço' };
export const dynamic = 'force-dynamic';

export default async function PaginaEditarEspaco({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await exigirVerificadoPagina(`/lugares/meus/${id}/editar`);
  let espaco: Espaco;
  try {
    espaco = await obterMeuEspaco(id, u.id);
  } catch (e) {
    if (e instanceof ErroAplicacao) notFound();
    throw e;
  }
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">EDITAR ESPAÇO</h1>
      <FormularioEspaco espaco={espaco} />
    </section>
  );
}
