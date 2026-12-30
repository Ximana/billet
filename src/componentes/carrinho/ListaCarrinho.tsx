'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCarrinho } from '@/contextos/CarrinhoContexto';
import { SeletorQuantidade } from '@/componentes/ui/SeletorQuantidade';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { useIdioma, useT } from '@/i18n/cliente';

export function ListaCarrinho() {
  const idioma = useIdioma(); const t = useT();
  const router = useRouter();
  const { itens, carregado, alterarQuantidade, remover, limpar, definirCompraDirecta } = useCarrinho();

  if (!carregado) return <p className="vazio">{t('A carregar o carrinho…')}</p>;
  if (itens.length === 0) return <p className="vazio">{t('O seu carrinho está vazio.')}{' '}<Link href="/categorias">{t('Explorar eventos')}</Link></p>;

  const total = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);

  return (
    <div className="carrinho">
      <ul className="carrinho__lista">
        {itens.map((i) => (
          <li key={`${i.eventoId}-${i.tipoId}`} className="carrinho__linha">
            <div>
              <Link href={`/evento/${i.eventoId}`}><strong>{i.titulo}</strong></Link>
              <p>{i.tipoNome} · {formatarKz(i.preco, idioma)} · {i.dataInicio ? formatarPeriodoCurto(i.dataInicio, i.dataFim, idioma) : i.periodo}</p>
            </div>
            <SeletorQuantidade rotulo={t('ingressos {tipoNome} de {titulo}', { tipoNome: i.tipoNome, titulo: i.titulo })} valor={i.quantidade} minimo={1} maximo={i.limite ?? 10}
              aoAlterar={(v) => alterarQuantidade(i.eventoId, i.tipoId, v)} />
            <strong>{formatarKz(i.preco * i.quantidade, idioma)}</strong>
            <button type="button" className="botao botao--contorno" onClick={() => remover(i.eventoId, i.tipoId)}>{t('Remover')}</button>
          </li>
        ))}
      </ul>
      <div className="carrinho__resumo">
        <p className="compra__total">{t('Total de Compra:')}{' '}<strong>{formatarKz(total, idioma)}</strong></p>
        <p className="aviso">{t('O preço final e a disponibilidade são confirmados ao pagar.')}</p>
        <div className="compra__accoes">
          <button type="button" className="botao botao--verde" onClick={() => { definirCompraDirecta(null); router.push('/pagamento'); }}>{t('Pagar')}</button>
          <button type="button" className="botao botao--vermelho" onClick={limpar}>{t('Esvaziar carrinho')}</button>
        </div>
      </div>
    </div>
  );
}
