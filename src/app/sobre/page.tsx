import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sobre a Billet' };

export default function PaginaSobre() {
  return (
    <section className="contentor sobre">
      <p className="sobre__intro">
        Somos uma plataforma tecnológica angolana, concebida para transformar a forma como os eventos são comercializados, geridos, distribuídos e acompanhados em Angola.
      </p>
      <div className="sobre__grelha">
        <div className="sobre__bloco sobre__bloco--missao">
          <h2>MISSÃO</h2>
          <p>Simplificar o acesso aos eventos através de tecnologia segura, pagamentos acessíveis, gestão inteligente e distribuição digital de ingressos.</p>
        </div>
        <div className="sobre__bloco sobre__bloco--visao">
          <h2>VISÃO</h2>
          <p>Tornar a <em>BILLET</em> uma referência nacional em venda e gestão digital de ingressos, oferecendo uma experiência integrada a compradores, promotores, artistas, espaços de eventos e marcas.</p>
        </div>
        <div className="sobre__bloco sobre__bloco--valores">
          <h2>VALORES</h2>
          <p>Dispomos de um team completamente jovem, disruptivo, experiente e que executa as operações com integridade, empenho, disciplina, honestidade e empatia.</p>
        </div>
        <p className="sobre__lema">Cada evento <strong>a um ingresso de distância.</strong></p>
      </div>
    </section>
  );
}
