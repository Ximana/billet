'use client';

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="contentor pagina-centrada">
      <h1>Algo correu mal</h1>
      <p>Ocorreu um erro inesperado. Tente novamente.</p>
      <button type="button" className="botao botao--amarelo" onClick={reset}>Tentar novamente</button>
    </section>
  );
}
