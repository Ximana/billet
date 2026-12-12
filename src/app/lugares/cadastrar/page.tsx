import type { Metadata } from 'next';
import { FormularioEspaco } from '@/componentes/lugares/FormularioEspaco';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';

export const metadata: Metadata = { title: 'Cadastrar espaço' };

export default async function PaginaCadastrarEspaco() {
  await exigirVerificadoPagina('/lugares/cadastrar');
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">CADASTRAR ESPAÇO</h1>
      <p className="migalhas">Divulgue o seu espaço a quem organiza eventos. O cadastro é gratuito e passa por aprovação.</p>
      <FormularioEspaco />
    </section>
  );
}
