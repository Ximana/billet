/**
 * Migra para o Cloudinary os ficheiros que ainda estão em disco (`/api/ficheiros/…`) e actualiza a base de dados.
 *
 *   npm run imagens:migrar -- --simular        só mostra o que faria
 *   npm run imagens:migrar                     envia e actualiza os URLs
 *   npm run imagens:migrar -- --apagar-locais  idem, e apaga os ficheiros locais enviados com sucesso
 *
 * É seguro repetir: só toca em URLs que ainda sejam locais. Ficheiros em falta no disco ficam como estão.
 */
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { guardarNoCloudinary } from '../src/servidor/armazenamento/cloudinary';
import { cloudinaryConfigurado } from '../src/servidor/armazenamento/configuracao';
import { NOME_VALIDO, PASTA, PREFIXO_LOCAL } from '../src/servidor/armazenamento/disco';

const simular = process.argv.includes('--simular');
const apagarLocais = process.argv.includes('--apagar-locais');
const bd = new PrismaClient();

async function main() {
  if (!simular && !cloudinaryConfigurado()) throw new Error('Defina CLOUDINARY_URL no .env antes de migrar.');

  const eventos = await bd.evento.findMany({ select: { id: true, slug: true, imagemPrincipal: true, galeria: true } });
  const locais = new Set<string>();
  for (const e of eventos) for (const u of [e.imagemPrincipal, ...e.galeria]) if (u?.startsWith(PREFIXO_LOCAL)) locais.add(u);
  console.log(`${locais.size} ficheiro(s) local(is) em ${eventos.length} evento(s).`);

  const novos = new Map<string, string>();
  const lista = [...locais];
  let proximo = 0;
  // 4 envios em simultâneo: rápido sem esgotar a ligação nem os limites do Cloudinary.
  await Promise.all(Array.from({ length: Math.min(4, lista.length) }, async () => {
    while (proximo < lista.length) {
      const url = lista[proximo++];
      const nome = url.slice(PREFIXO_LOCAL.length);
      if (!NOME_VALIDO.test(nome)) { console.warn(`  ignorado (nome inválido): ${url}`); continue; }
      if (simular) { console.log(`  enviaria ${nome}`); continue; }
      try {
        const extensao = nome.split('.')[1];
        const dados = await readFile(path.join(PASTA, nome));
        novos.set(url, await guardarNoCloudinary({ tipo: extensao === 'mp4' || extensao === 'webm' ? 'video' : 'imagem', dados, extensao }));
        console.log(`  ok ${nome}`);
      } catch (erro) {
        console.warn(`  falhou ${nome}: ${(erro as Error).message}`);
      }
    }
  }));

  if (simular) return;
  const troca = (u: string) => novos.get(u) ?? u;
  let actualizados = 0;
  for (const e of eventos) {
    const principal = e.imagemPrincipal ? troca(e.imagemPrincipal) : e.imagemPrincipal;
    const galeria = e.galeria.map(troca);
    if (principal === e.imagemPrincipal && galeria.every((u, i) => u === e.galeria[i])) continue;
    await bd.evento.update({ where: { id: e.id }, data: { imagemPrincipal: principal, galeria } });
    actualizados++;
  }
  console.log(`${novos.size} ficheiro(s) enviado(s); ${actualizados} evento(s) actualizado(s).`);

  if (apagarLocais) {
    await Promise.all([...novos.keys()].map((u) => rm(path.join(PASTA, u.slice(PREFIXO_LOCAL.length)), { force: true })));
    console.log('Ficheiros locais apagados.');
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => bd.$disconnect());
