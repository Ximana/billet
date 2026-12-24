import type { Metadata } from 'next';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Sobre a Billet') };
}

export default async function PaginaSobre({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor sobre">
      <p className="sobre__intro">{t('Somos uma plataforma tecnológica angolana, concebida para transformar a forma como os eventos são comercializados, geridos, distribuídos e acompanhados em Angola.')}</p>
      <div className="sobre__grelha">
        <div className="sobre__bloco sobre__bloco--missao">
          <h2>{t('MISSÃO')}</h2>
          <p>{t('Simplificar o acesso aos eventos através de tecnologia segura, pagamentos acessíveis, gestão inteligente e distribuição digital de ingressos.')}</p>
        </div>
        <div className="sobre__bloco sobre__bloco--visao">
          <h2>{t('VISÃO')}</h2>
          <p>{t('Tornar a')}{' '}<em>BILLET</em>{' '}{t('uma referência nacional em venda e gestão digital de ingressos, oferecendo uma experiência integrada a compradores, promotores, artistas, espaços de eventos e marcas.')}</p>
        </div>
        <div className="sobre__bloco sobre__bloco--valores">
          <h2>VALORES</h2>
          <p>{t('Dispomos de um team completamente jovem, disruptivo, experiente e que executa as operações com integridade, empenho, disciplina, honestidade e empatia.')}</p>
        </div>
        <p className="sobre__lema">{t('Cada evento')}{' '}<strong>{t('a um ingresso de distância.')}</strong></p>
      </div>
    </section>
  );
}
