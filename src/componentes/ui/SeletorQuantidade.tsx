interface Props {
  valor: number;
  aoAlterar: (novo: number) => void;
  minimo?: number;
  maximo?: number;
  rotulo: string;
}

export function SeletorQuantidade({ valor, aoAlterar, minimo = 0, maximo = 99, rotulo }: Props) {
  return (
    <div className="seletor" role="group" aria-label={rotulo}>
      <button type="button" onClick={() => aoAlterar(Math.max(minimo, valor - 1))} disabled={valor <= minimo} aria-label={`Diminuir ${rotulo}`}>
        −
      </button>
      <output aria-live="polite">{valor}</output>
      <button type="button" onClick={() => aoAlterar(Math.min(maximo, valor + 1))} disabled={valor >= maximo} aria-label={`Aumentar ${rotulo}`}>
        +
      </button>
    </div>
  );
}
