import Link from 'next/link';

export default function NaoEncontrado() {
  return (
    <section className="contentor pagina-centrada">
      <h1>Página não encontrada</h1>
      <p>A página que procura não existe ou foi movida.</p>
      <Link href="/" className="botao botao--amarelo">Voltar ao início</Link>
    </section>
  );
}
