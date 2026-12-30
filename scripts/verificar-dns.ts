/**
 * Verifica os registos que fazem os emails chegar à caixa de entrada.
 *   npm run dns -- billet.co.ao [selector-dkim…]
 * Os selectores DKIM são os indicados pelo fornecedor de email (no Brevo: brevo1 e brevo2).
 */
import { resolveCname, resolveTxt } from 'node:dns/promises';

const [dominio, ...selectores] = process.argv.slice(2);
if (!dominio) {
  console.error('Uso: npm run dns -- o-seu-dominio [selector-dkim…]');
  process.exit(2);
}

/** «Não existe» é uma resposta; uma consulta que falha não prova que o registo falta. */
const semRegisto = (e: NodeJS.ErrnoException): string[] => {
  if (e.code === 'ENOTFOUND' || e.code === 'ENODATA') return [];
  throw new Error(`não foi possível consultar o DNS (${e.code}). Verifique a ligação e tente de novo.`);
};
const txt = (nome: string) => resolveTxt(nome).then((r) => r.map((p) => p.join(''))).catch(semRegisto);
let falhas = 0;
function registar(ok: boolean, nome: string, pormenor: string) {
  if (!ok) falhas++;
  console.log(`${ok ? 'OK   ' : 'FALTA'} ${nome}: ${pormenor}`);
}

async function principal() {
  const spf = (await txt(dominio)).filter((r) => r.startsWith('v=spf1'));
  registar(spf.length === 1, 'SPF', spf.length > 1 ? 'há mais de um registo SPF (só pode haver um)' : (spf[0] ?? 'sem registo v=spf1'));

  const dmarc = (await txt(`_dmarc.${dominio}`)).find((r) => r.startsWith('v=DMARC1'));
  registar(!!dmarc, 'DMARC', dmarc ?? `sem registo em _dmarc.${dominio}`);

  let dkim = false;
  for (const s of selectores.length ? selectores : ['brevo1', 'brevo2', 'mail']) {
    const nome = `${s}._domainkey.${dominio}`;
    const valor = (await resolveCname(nome).catch(semRegisto))[0] ?? (await txt(nome)).find((r) => /(^|;)\s*p=\S/.test(r));
    if (valor) {
      dkim = true;
      console.log(`     ${nome} → ${valor.slice(0, 70)}`);
    }
  }
  registar(dkim, 'DKIM', dkim ? 'encontrado' : 'nenhum selector respondeu (confirme os nomes no painel do fornecedor)');
  process.exit(falhas ? 1 : 0);
}

principal().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(2);
});
