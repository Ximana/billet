import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContactoEspaco } from '@/componentes/lugares/ContactoEspaco';
import { GaleriaEspaco } from '@/componentes/lugares/GaleriaEspaco';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { obterContactoEspaco, obterEspaco } from '@/servidor/servicos/espacos';
import { ROTULO_ESPACO } from '@/utilitarios/espacos';
import { formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string; id: string }> }): Promise<Metadata> {
  const { idioma, id } = await params; const t = tradutor(idioma);
  const e = await obterEspaco(id);
  if (!e) return { title: t('Espaço não encontrado') };
  const descricao = t('{tipo} em {cidade}, {provincia}. Capacidade para {n} pessoas.', { tipo: t(e.tipo), cidade: e.cidade, provincia: e.provincia, n: e.capacidade });
  return seo(idioma, `/lugares/${id}`, { titulo: e.nome, descricao, imagem: e.imagens[0] });
}

export default async function PaginaEspaco({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { id } = await params;
  const u = await obterUtilizadorActual();
  const e = await obterEspaco(id, u);
  if (!e) notFound();
  const contacto = u?.emailVerificado && e.estado === 'PUBLICADO' ? await obterContactoEspaco(e.id) : null;
  return (
    <section className="contentor lugar">
      <p className="migalhas"><Link href="/lugares">{t('Lugares para evento')}</Link> / {e.nome}</p>
      {e.estado !== 'PUBLICADO' && <p className="aviso">{t('Este espaço não está público ({n}). Só você o vê.', { n: t(ROTULO_ESPACO[e.estado]) })}</p>}
      <div className="lugar__corpo">
        <GaleriaEspaco imagens={e.imagens} nome={e.nome} />
        <div className="lugar__info">
          <span className="pilula">{t(e.tipo)}</span>
          <h1>{e.nome}</h1>
          <p className="lugar__local">{e.endereco} — {e.cidade}, {e.provincia}</p>
          <dl className="lugar__dados">
            <div><dt>{t('Capacidade')}</dt><dd>{e.capacidade.toLocaleString(idioma === 'en' ? 'en-GB' : idioma)} {t('pessoas')}</dd></div>
            <div><dt>{t('Preço')}</dt><dd>{e.preco ? t('desde {valor} / dia', { valor: formatarKz(e.preco, idioma) }) : t('Sob consulta')}</dd></div>
          </dl>
          <p className="lugar__descricao">{e.descricao}</p>
          {e.comodidades.length > 0 && (
            <>
              <h2>{t('Comodidades')}</h2>
              <ul className="lugar__comodidades">{e.comodidades.map((c) => <li key={c}>{t(c)}</li>)}</ul>
            </>
          )}
          {e.estado === 'PUBLICADO' && (contacto
            ? <ContactoEspaco id={e.id} nome={e.nome} contacto={contacto} />
            : (
              <div className="lugar-contacto">
                <h2>{t('Contactar o proprietário')}</h2>
                {!u
                  ? <p><Link href={`/entrar?proximo=${encodeURIComponent(`/lugares/${e.id}`)}`}>{t('Entre na sua conta')}</Link>{' '}{t('para ver os contactos e pedir informações.')}{' '}<Link href="/registar">{t('Criar conta')}</Link></p>
                  : <p>{t('Confirme o seu email para ver os contactos deste espaço.')}</p>}
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
