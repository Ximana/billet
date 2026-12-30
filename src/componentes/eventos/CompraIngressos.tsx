'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useCarrinho } from '@/contextos/CarrinhoContexto';
import { SeletorQuantidade } from '@/componentes/ui/SeletorQuantidade';
import type { Evento, ItemCarrinho } from '@/tipos';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { useIdioma, useT } from '@/i18n/cliente';

export function CompraIngressos({ evento }: { evento: Evento }) {
  const idioma = useIdioma(); const tr = useT();
  const router = useRouter();
  const { adicionar, definirCompraDirecta } = useCarrinho();
  const [quantidades, setQuantidades] = useState<Record<string, number>>({});
  const [adicionado, setAdicionado] = useState(false);
  const encerrado = evento.vendasEncerradas || evento.terminado;

  const itens: ItemCarrinho[] = useMemo(
    () => evento.ingressos
      .filter((t) => (quantidades[t.id] ?? 0) > 0)
      .map((t) => ({
        eventoId: evento.id, tipoId: t.id, quantidade: quantidades[t.id], titulo: evento.titulo, tipoNome: t.nome,
        preco: t.preco, limite: t.limiteCompra, periodo: formatarPeriodoCurto(evento.dataInicio, evento.dataFim, idioma), local: evento.local, dataInicio: evento.dataInicio, dataFim: evento.dataFim,
      })),
    [evento, quantidades, idioma],
  );
  const total = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
  const semSelecao = itens.length === 0;

  function alterar(id: string, valor: number) {
    setAdicionado(false);
    setQuantidades((q) => ({ ...q, [id]: valor }));
  }

  return (
    <section className="compra" aria-labelledby="titulo-ingressos">
      <h2 id="titulo-ingressos">{tr('Ingressos')}</h2>

      {encerrado && <p className="aviso">{evento.terminado ? tr('Este evento já terminou.') : tr('As vendas deste evento foram encerradas.')}</p>}

      {evento.ingressos.map((t) => (
        <div key={t.id} className="compra__tipo">
          <p className="compra__preco">{t.nome} | <strong>{formatarKz(t.preco, idioma)}</strong></p>
          {t.descricao && <p className="compra__descricao">{t.descricao}</p>}
          {t.disponiveis === 0 ? (
            <p className="compra__esgotado">{tr('Esgotado')}</p>
          ) : (
            <SeletorQuantidade
              rotulo={tr('ingressos {nome}', { nome: t.nome })}
              valor={quantidades[t.id] ?? 0}
              maximo={Math.min(t.disponiveis, t.limiteCompra)}
              aoAlterar={(v) => alterar(t.id, v)}
            />
          )}
          {t.disponiveis > 0 && t.disponiveis <= 20 && <small>{tr('Restam {disponiveis} lugares', { disponiveis: t.disponiveis })}</small>}
        </div>
      ))}

      <p className="compra__total">{tr('Total de Compra:')}{' '}<strong>{formatarKz(total, idioma)}</strong></p>

      <div className="compra__accoes">
        <button type="button" className="botao botao--verde" disabled={semSelecao || encerrado}
          onClick={() => { definirCompraDirecta(itens); router.push('/pagamento'); }}>{tr('Pagar')}</button>
        <button type="button" className="botao botao--amarelo" disabled={semSelecao || encerrado}
          onClick={() => { adicionar(itens); setQuantidades({}); setAdicionado(true); }}>{tr('Carrinho')}</button>
        <button type="button" className="botao botao--vermelho" disabled={semSelecao}
          onClick={() => { setQuantidades({}); setAdicionado(false); }}>{tr('Descartar')}</button>
      </div>

      {adicionado && (
        <p className="aviso aviso--sucesso" role="status">{tr('Ingressos adicionados ao carrinho.')}{' '}<Link href="/carrinho">{tr('Ver carrinho')}</Link>
        </p>
      )}
    </section>
  );
}
