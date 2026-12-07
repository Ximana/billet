// Só serve ficheiros antigos guardados em disco; os novos são entregues directamente pelo Cloudinary.
import { lerFicheiro } from '@/servidor/armazenamento';
import { manipulador } from '@/servidor/http';
import { naoEncontrado } from '@/servidor/erros';

export const GET = manipulador<{ nome: string }>(async (_req, { nome }) => {
  const ficheiro = await lerFicheiro(nome);
  if (!ficheiro) throw naoEncontrado('Ficheiro não encontrado.');
  return new Response(new Uint8Array(ficheiro.dados), {
    headers: { 'Content-Type': ficheiro.tipo, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
});
