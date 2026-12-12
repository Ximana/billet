import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarMinhasCampanhas } from '@/servidor/servicos/campanhas';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { ROTULO_CAMPANHA } from '@/utilitarios/publicidade';

export const metadata: Metadata = { title: 'As minhas campanhas' };
export const dynamic = 'force-dynamic';

export default async function PaginaMinhasCampanhas() {
  const u = await exigirVerificadoPagina('/publicitar/campanhas');
  const campanhas = await listarMinhasCampanhas(u.id);
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">AS MINHAS CAMPANHAS</h1>
      {campanhas.length === 0 ? (
        <p className="vazio">Ainda não criou campanhas. <Link href="/publicitar/criar">Criar campanha</Link></p>
      ) : (
        <ul className="gerir-lista">
          {campanhas.map((c) => (
            <li key={c.id}>
              <Link href={`/publicitar/campanhas/${c.id}`}>
                <strong>{c.titulo}</strong>
                <span>{c.local} · {formatarPeriodoCurto(c.dataInicio, c.dataFim)} · {ROTULO_CAMPANHA[c.estado]}</span>
                <span>Pacote {formatarKz(c.preco)} · {c.propostas.length} influenciador{c.propostas.length === 1 ? '' : 'es'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p><Link href="/publicitar/criar" className="botao botao--verde botao--pequeno">Nova campanha</Link></p>
    </section>
  );
}
