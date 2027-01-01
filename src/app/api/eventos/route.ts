import { limitar } from '@/servidor/limitador';
import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao, proibido } from '@/servidor/erros';
import { podeCriarEventos } from '@/servidor/piloto';
import { resumosEmCache } from '@/servidor/cache/consultas';
import { CACHE_PUBLICA, json, manipulador } from '@/servidor/http';
import { lerPagina } from '@/utilitarios/paginacao';
import { criarEvento, listarResumosPorIds } from '@/servidor/servicos/eventos';
import { esquemaEvento } from '@/servidor/validacao/esquemas';

export const GET = manipulador(async (req) => {
  const p = new URL(req.url).searchParams;
  // ?ids=a,b,c devolve só esses eventos (favoritos do navegador).
  const ids = p.get('ids');
  if (ids !== null) {
    const lista = ids.split(',').map((i) => i.trim()).filter((i) => i && i.length <= 120);
    return json(await listarResumosPorIds(lista), 200, CACHE_PUBLICA);
  }
  const pagina = await resumosEmCache({
    termo: p.get('q') ?? undefined, categoria: p.get('categoria') ?? undefined, pagina: lerPagina(p.get('pagina') ?? undefined),
  });
  return json(pagina, 200, CACHE_PUBLICA);
});

/** Criação de evento: multipart com `dados` (JSON), `principal` (imagem) e `galeria` (0 a 7 ficheiros). */
export const POST = manipulador(async (req) => {
  const utilizador = await exigirUtilizadorVerificado();
  if (!podeCriarEventos(utilizador)) throw proibido('Estamos numa fase piloto: por agora, só organizadores convidados criam eventos.');
  await limitar(`criar-evento:${utilizador.id}`, 15, 60 * 60_000);
  const form = await req.formData();
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(form.get('dados') ?? ''));
  } catch {
    throw new ErroAplicacao('Dados do evento inválidos.', 400);
  }
  const dados = esquemaEvento.parse(bruto);
  const principal = form.get('principal');
  const galeria = form.getAll('galeria').filter((f): f is File => f instanceof File && f.size > 0);
  const evento = await criarEvento(utilizador.id, dados, principal instanceof File && principal.size > 0 ? principal : null, galeria);
  return json({ id: evento.id, estado: evento.estado }, 201);
});
