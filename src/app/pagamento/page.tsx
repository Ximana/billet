import type { Metadata } from 'next';
import { FluxoPagamento } from '@/componentes/pagamento/FluxoPagamento';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';

export const metadata: Metadata = { title: 'Pagamento' };

export default async function PaginaPagamento() {
  await exigirVerificadoPagina('/pagamento');
  return (
    <section className="contentor">
      <h1 className="so-leitores">Pagamento</h1>
      <FluxoPagamento />
    </section>
  );
}
