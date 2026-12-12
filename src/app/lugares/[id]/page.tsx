import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContactoEspaco } from '@/componentes/lugares/ContactoEspaco';
import { GaleriaEspaco } from '@/componentes/lugares/GaleriaEspaco';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { obterContactoEspaco, obterEspaco } from '@/servidor/servicos/espacos';
import { ROTULO_ESPACO } from '@/utilitarios/espacos';
import { formatarKz } from '@/utilitarios/formatar';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const e = await obterEspaco(id);
  return e ? { title: e.nome, description: `${e.tipo} em ${e.cidade}, ${e.provincia}. Capacidade para ${e.capacidade} pessoas.` } : { title: 'Espaço não encontrado' };
}

export default async function PaginaEspaco({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await obterUtilizadorActual();
  const e = await obterEspaco(id, u);
  if (!e) notFound();
  const contacto = u?.emailVerificado && e.estado === 'PUBLICADO' ? await obterContactoEspaco(e.id) : null;
  return (
    <section className="contentor lugar">
      <p className="migalhas"><Link href="/lugares">Lugares para evento</Link> / {e.nome}</p>
      {e.estado !== 'PUBLICADO' && <p className="aviso">Este espaço não está público ({ROTULO_ESPACO[e.estado]}). Só você o vê.</p>}
      <div className="lugar__corpo">
        <GaleriaEspaco imagens={e.imagens} nome={e.nome} />
        <div className="lugar__info">
          <span className="pilula">{e.tipo}</span>
          <h1>{e.nome}</h1>
          <p className="lugar__local">{e.endereco} — {e.cidade}, {e.provincia}</p>
          <dl className="lugar__dados">
            <div><dt>Capacidade</dt><dd>{e.capacidade.toLocaleString('pt-AO')} pessoas</dd></div>
            <div><dt>Preço</dt><dd>{e.preco ? `desde ${formatarKz(e.preco)} / dia` : 'Sob consulta'}</dd></div>
          </dl>
          <p className="lugar__descricao">{e.descricao}</p>
          {e.comodidades.length > 0 && (
            <>
              <h2>Comodidades</h2>
              <ul className="lugar__comodidades">{e.comodidades.map((c) => <li key={c}>{c}</li>)}</ul>
            </>
          )}
          {e.estado === 'PUBLICADO' && (contacto
            ? <ContactoEspaco id={e.id} nome={e.nome} contacto={contacto} />
            : (
              <div className="lugar-contacto">
                <h2>Contactar o proprietário</h2>
                {!u
                  ? <p><Link href={`/entrar?proximo=${encodeURIComponent(`/lugares/${e.id}`)}`}>Entre na sua conta</Link> para ver os contactos e pedir informações. <Link href="/registar">Criar conta</Link></p>
                  : <p>Confirme o seu email para ver os contactos deste espaço.</p>}
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
