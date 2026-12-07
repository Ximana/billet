import { IconeLupa } from './Icones';

interface Props {
  accao: string;
  placeholder: string;
  valorInicial?: string;
}

/** Formulário GET simples: funciona em componentes de servidor, sem JavaScript no cliente. */
export function BarraPesquisa({ accao, placeholder, valorInicial = '' }: Props) {
  return (
    <form className="pesquisa" action={accao} method="get" role="search">
      <IconeLupa width={26} height={26} />
      <input type="search" name="q" defaultValue={valorInicial} placeholder={placeholder} aria-label={placeholder} />
      <button type="submit">Pesquisar</button>
    </form>
  );
}
